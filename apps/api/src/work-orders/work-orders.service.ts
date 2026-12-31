import { Injectable, BadRequestException } from "@nestjs/common";
import { DataSource, In } from "typeorm";
import { Room, Reservation, RoomBlock, WorkOrder } from "../entities";
import { overlaps, validatePeriod } from "../domain";
import { RoomBlocksService } from "../room-blocks/room-blocks.service";

@Injectable()
export class WorkOrdersService {
  constructor(
    private readonly db: DataSource,
    private readonly blocks: RoomBlocksService,
  ) {}
  private fail(error: unknown): never {
    throw new BadRequestException(
      error instanceof Error ? error.message : "요청을 처리하지 못했습니다.",
    );
  }
  async hydrateWork(work: WorkOrder, manager = this.db.manager) {
    const blocks = await manager.find(RoomBlock, {
      where: { workId: work.id },
      order: { roomId: "ASC" },
    });
    return {
      ...work,
      blocks: await Promise.all(
        blocks.map((b) => this.blocks.hydrate(b, manager)),
      ),
    };
  }
  async works() {
    const works = await this.db
      .getRepository(WorkOrder)
      .find({ order: { createdAt: "DESC", id: "DESC" } });
    return Promise.all(works.map((w) => this.hydrateWork(w)));
  }
  async previewWork(
    roomIds: number[],
    startDate: string,
    endDate: string,
    manager = this.db.manager,
  ) {
    try {
      validatePeriod(startDate, endDate);
    } catch (e) {
      this.fail(e);
    }
    const ids = [...new Set(roomIds)];
    if (
      !ids.length ||
      ids.length > 100 ||
      ids.some((id) => !Number.isInteger(id) || id <= 0)
    )
      throw new BadRequestException(
        "객실을 1개 이상 100개 이하로 선택해 주세요.",
      );
    const rooms = await manager.find(Room, {
      where: { id: In(ids) },
      order: { number: "ASC" },
    });
    if (rooms.length !== ids.length)
      throw new BadRequestException("존재하지 않는 객실이 포함되어 있습니다.");
    const reservations = await manager.find(Reservation, {
      where: { roomId: In(ids) },
      order: { checkIn: "ASC", id: "ASC" },
    });
    return rooms.map((room) => ({
      room,
      reservations: reservations.filter(
        (r) =>
          r.roomId === room.id &&
          r.status !== "CANCELLED" &&
          overlaps(startDate, endDate, r.checkIn, r.checkOut),
      ),
    }));
  }
  async createWork(
    roomIds: number[],
    kind: string,
    startDate: string,
    endDate: string,
    reason: string,
  ) {
    this.blocks.validate(startDate, endDate, reason);
    if (!["REPAIR", "MAINTENANCE", "INSPECTION"].includes(kind))
      throw new BadRequestException("작업 종류를 선택해 주세요.");
    return this.db.transaction(async (manager) => {
      const preview = await this.previewWork(
        roomIds,
        startDate,
        endDate,
        manager,
      );
      const work = await manager.save(
        WorkOrder,
        manager.create(WorkOrder, {
          kind,
          startDate,
          endDate,
          reason: reason.trim(),
          status: "PLANNED",
        }),
      );
      for (const { room } of preview) {
        const block = await manager.save(
          RoomBlock,
          manager.create(RoomBlock, {
            workId: work.id,
            roomId: room.id,
            startDate,
            endDate,
            reason: work.reason,
            status: "OPEN",
          }),
        );
        await this.blocks.sync(manager, block);
      }
      return this.hydrateWork(work, manager);
    });
  }
  async setWorkStatus(id: number, version: number, status: string) {
    if (!["PLANNED", "IN_PROGRESS", "COMPLETED"].includes(status))
      throw new BadRequestException("올바르지 않은 작업 상태입니다.");
    return this.db.transaction(async (manager) => {
      const result = await manager
        .createQueryBuilder()
        .update(WorkOrder)
        .set({ status, version: () => "version + 1" })
        .where("id = :id AND version = :version", { id, version })
        .execute();
      if (!result.affected)
        throw new BadRequestException(
          "다른 사용자가 수정했거나 존재하지 않는 작업입니다. 새로고침 후 다시 확인해 주세요.",
        );
      await manager.update(
        RoomBlock,
        { workId: id },
        { status: status === "COMPLETED" ? "RESOLVED" : "OPEN" },
      );
      return this.hydrateWork(
        await manager.findOneByOrFail(WorkOrder, { id }),
        manager,
      );
    });
  }
}
