import { Injectable, BadRequestException } from "@nestjs/common";
import { DataSource, EntityManager } from "typeorm";
import { Room, Reservation, RoomBlock, Impact, ActionEvent } from "../entities";
import { overlaps, validatePeriod } from "../domain";

@Injectable()
export class RoomBlocksService {
  constructor(private readonly db: DataSource) {}
  private fail(error: unknown): never {
    throw new BadRequestException(
      error instanceof Error ? error.message : "요청을 처리하지 못했습니다.",
    );
  }
  async hydrateImpact(impact: Impact, manager = this.db.manager) {
    const reservation = await manager.findOneByOrFail(Reservation, {
      id: impact.reservationId,
    });
    const block = await manager.findOneByOrFail(RoomBlock, {
      id: impact.blockId,
    });
    return {
      ...impact,
      active:
        reservation.status !== "CANCELLED" &&
        reservation.roomId === block.roomId &&
        overlaps(
          block.startDate,
          block.endDate,
          reservation.checkIn,
          reservation.checkOut,
        ),
      reservation,
      events: await manager.find(ActionEvent, {
        where: { impactId: impact.id },
        order: { createdAt: "DESC", id: "DESC" },
      }),
    };
  }
  async hydrate(block: RoomBlock, manager = this.db.manager) {
    const room = await manager.findOneByOrFail(Room, { id: block.roomId });
    const impacts = await manager.find(Impact, {
      where: { blockId: block.id },
      order: { id: "ASC" },
    });
    return {
      ...block,
      room,
      impacts: await Promise.all(
        impacts.map((i) => this.hydrateImpact(i, manager)),
      ),
    };
  }
  async sync(manager: EntityManager, block: RoomBlock) {
    const candidates = await manager.find(Reservation, {
      where: { roomId: block.roomId },
    });
    const existing = await manager.find(Impact, {
      where: { blockId: block.id },
    });
    const ids = new Set(existing.map((i) => i.reservationId));
    for (const r of candidates)
      if (
        r.status !== "CANCELLED" &&
        overlaps(block.startDate, block.endDate, r.checkIn, r.checkOut) &&
        !ids.has(r.id)
      )
        await manager.save(
          Impact,
          manager.create(Impact, {
            blockId: block.id,
            reservationId: r.id,
            status: "NEEDS_ACTION",
          }),
        );
  }
  validate(start: string, end: string, reason: string) {
    try {
      validatePeriod(start, end);
      if (!reason.trim() || reason.trim().length > 500)
        throw new Error("사유를 1자 이상 500자 이하로 입력해 주세요.");
    } catch (e) {
      this.fail(e);
    }
  }
  async create(
    roomId: number,
    startDate: string,
    endDate: string,
    reason: string,
  ) {
    this.validate(startDate, endDate, reason);
    return this.db.transaction(async (manager) => {
      if (!(await manager.findOneBy(Room, { id: roomId })))
        throw new BadRequestException("객실을 찾을 수 없습니다.");
      const b = await manager.save(
        RoomBlock,
        manager.create(RoomBlock, {
          roomId,
          startDate,
          endDate,
          reason: reason.trim(),
          status: "OPEN",
        }),
      );
      await this.sync(manager, b);
      return this.hydrate(b, manager);
    });
  }
  async update(
    id: number,
    version: number,
    startDate: string,
    endDate: string,
    reason: string,
  ) {
    this.validate(startDate, endDate, reason);
    const existing = await this.db.getRepository(RoomBlock).findOneBy({ id });
    if (existing?.workId)
      throw new BadRequestException(
        "작업으로 등록된 객실은 개별 기간을 수정할 수 없습니다.",
      );
    return this.db.transaction(async (manager) => {
      const result = await manager
        .createQueryBuilder()
        .update(RoomBlock)
        .set({
          startDate,
          endDate,
          reason: reason.trim(),
          version: () => "version + 1",
        })
        .where("id = :id AND version = :version", { id, version })
        .execute();
      if (!result.affected)
        throw new BadRequestException(
          "다른 사용자가 수정했거나 존재하지 않는 장애입니다. 새로고침 후 다시 확인해 주세요.",
        );
      const b = await manager.findOneByOrFail(RoomBlock, { id });
      await this.sync(manager, b);
      return this.hydrate(b, manager);
    });
  }
  async setBlockStatus(id: number, version: number, status: string) {
    if (!["OPEN", "RESOLVED"].includes(status))
      throw new BadRequestException("올바르지 않은 장애 상태입니다.");
    const existing = await this.db.getRepository(RoomBlock).findOneBy({ id });
    if (existing?.workId)
      throw new BadRequestException(
        "작업으로 등록된 객실은 작업 화면에서 상태를 변경해 주세요.",
      );
    return this.db.transaction(async (manager) => {
      const result = await manager
        .createQueryBuilder()
        .update(RoomBlock)
        .set({ status, version: () => "version + 1" })
        .where("id = :id AND version = :version", { id, version })
        .execute();
      if (!result.affected)
        throw new BadRequestException(
          "다른 사용자가 수정했거나 존재하지 않는 장애입니다. 새로고침 후 다시 확인해 주세요.",
        );
      return this.hydrate(
        await manager.findOneByOrFail(RoomBlock, { id }),
        manager,
      );
    });
  }

  async blocks() {
    const rows = await this.db
      .getRepository(RoomBlock)
      .find({ order: { createdAt: "DESC", id: "DESC" } });
    return Promise.all(rows.map((b) => this.hydrate(b)));
  }
}
