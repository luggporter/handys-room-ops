import { Injectable, BadRequestException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { Impact, ActionEvent } from "../entities";
import { validateAction } from "../domain";
import { RoomBlocksService } from "../room-blocks/room-blocks.service";

@Injectable()
export class ReservationActionsService {
  constructor(
    private readonly db: DataSource,
    private readonly blocks: RoomBlocksService,
  ) {}
  private fail(error: unknown): never {
    throw new BadRequestException(
      error instanceof Error ? error.message : "요청을 처리하지 못했습니다.",
    );
  }
  async action(
    id: number,
    version: number,
    status: string,
    note: string,
    actor: string,
  ) {
    try {
      validateAction(status, note);
      if (!actor.trim() || actor.trim().length > 100)
        throw new Error("담당자 이름을 입력해 주세요.");
    } catch (e) {
      this.fail(e);
    }
    return this.db.transaction(async (manager) => {
      const impact = await manager.findOneBy(Impact, { id });
      if (!impact)
        throw new BadRequestException("조치 대상을 찾을 수 없습니다.");
      const current = await this.blocks.hydrateImpact(impact, manager);
      if (!current.active)
        throw new BadRequestException("현재 영향 대상이 아닌 예약입니다.");
      const r = await manager
        .createQueryBuilder()
        .update(Impact)
        .set({ status, version: () => "version + 1" })
        .where("id = :id AND version = :version", { id, version })
        .execute();
      if (!r.affected)
        throw new BadRequestException(
          "다른 사용자가 수정했습니다. 새로고침 후 다시 확인해 주세요.",
        );
      await manager.save(
        ActionEvent,
        manager.create(ActionEvent, {
          impactId: id,
          status,
          note: note.trim(),
          actor: actor.trim(),
        }),
      );
      return this.blocks.hydrateImpact(
        await manager.findOneByOrFail(Impact, { id }),
        manager,
      );
    });
  }
}
