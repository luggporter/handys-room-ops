"use client";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
} from "@chakra-ui/react";
import { Icon } from "../../components/icon";
import { labels, pretty } from "./display";
import type { OperationsState } from "./use-operations";

type Props = Pick<
  OperationsState,
  | "detailDialog"
  | "active"
  | "block"
  | "openEdit"
  | "busy"
  | "changeBlockStatus"
  | "blockStatusLabel"
  | "navigate"
  | "pending"
  | "impacts"
  | "openAction"
>;

export function BlockDetailModal({
  detailDialog,
  active,
  block,
  openEdit,
  busy,
  changeBlockStatus,
  blockStatusLabel,
  navigate,
  pending,
  impacts,
  openAction,
}: Props) {
  return (
    <Modal
      isOpen={detailDialog.isOpen}
      onClose={detailDialog.onClose}
      isCentered
      size="6xl"
      scrollBehavior="inside"
    >
      <ModalOverlay />
      <ModalContent maxW="1100px" mx={4} maxH="90vh">
        <ModalHeader>객실 사용 중지 상세</ModalHeader>
        <ModalCloseButton aria-label="상세 닫기" />
        <ModalBody pb={6}>
          <section className="detail-modal-section">
            <div className="section-head">
              <div>
                <div className="section-title">
                  영향 예약 및 조치{" "}
                  <span className="section-count">{active.length}</span>
                </div>
                <div className="section-sub">
                  선택한 사용 중지 건에 연결된 예약과 처리 이력입니다.
                </div>
              </div>
              {block && !block.workId && (
                <div className="detail-actions">
                  <button className="outline-button" onClick={openEdit}>
                    기간 · 사유 수정
                  </button>
                  <button
                    className="outline-button"
                    disabled={busy}
                    onClick={() => void changeBlockStatus()}
                  >
                    {block.status === "RESOLVED"
                      ? "수리 다시 열기"
                      : "수리 완료 처리"}
                  </button>
                </div>
              )}
            </div>
            {!block ? (
              <div className="empty">
                목록에서 사용 중지 건을 선택해 주세요.
              </div>
            ) : (
              <div className="detail">
                <div className="detail-banner">
                  <div className="detail-banner-icon">
                    <Icon name="bed" size={21} />
                  </div>
                  <div className="detail-banner-main">
                    <b>
                      {block.room.number}호 <span>· {block.room.type}</span>
                    </b>
                    <p>{block.reason}</p>
                  </div>
                  <div className="detail-banner-period">
                    <span>사용 중지 기간</span>
                    <b>
                      {pretty(block.startDate)} ~ {pretty(block.endDate)}
                    </b>
                  </div>
                  <span
                    className={
                      "badge " +
                      (block.status === "RESOLVED" ? "done" : "progress")
                    }
                  >
                    {blockStatusLabel(block)}
                  </span>
                </div>
                {block.workId && (
                  <p className="work-link-note">
                    이 객실은 작업에 포함되어 있습니다. 작업 상태는{" "}
                    <button
                      className="room-link"
                      onClick={() => {
                        detailDialog.onClose();
                        navigate("works");
                      }}
                    >
                      수리 · 보수 · 점검
                    </button>
                    에서 변경해 주세요.
                  </p>
                )}
                <div className="detail-summary">
                  <div>
                    <b>예약별 조치 현황</b>
                    <span>
                      영향 예약 {active.length}건 · 미완료 {pending.length}건
                    </span>
                  </div>
                  <small>수리 상태와 예약별 조치는 별도로 관리됩니다.</small>
                </div>
                {impacts.length === 0 ? (
                  <div className="empty">
                    해당 기간에 배정된 예약이 없습니다.
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table impact-table">
                      <thead>
                        <tr>
                          <th>예약 정보</th>
                          <th>숙박 기간</th>
                          <th>조치 상태</th>
                          <th>최근 조치 내용</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {impacts.map((i) => (
                          <tr
                            key={i.id}
                            className={!i.active ? "inactive-row" : ""}
                          >
                            <td>
                              <strong>예약 #{i.reservation.id}</strong>
                              <small className="date-sub">
                                {i.reservation.guestName}
                              </small>
                            </td>
                            <td>
                              <b className="date-text">
                                {pretty(i.reservation.checkIn)} ~{" "}
                                {pretty(i.reservation.checkOut)}
                              </b>
                            </td>
                            <td>
                              <span
                                className={
                                  "badge " +
                                  (!i.active
                                    ? "neutral"
                                    : i.status === "DONE"
                                      ? "done"
                                      : i.status === "IN_PROGRESS"
                                        ? "progress"
                                        : "warn")
                                }
                              >
                                {i.active ? labels[i.status] : "현재 영향 없음"}
                              </span>
                            </td>
                            <td>
                              {i.events.length ? (
                                <div className="latest-event">
                                  {i.events[0].note}
                                  <small>
                                    {i.events[0].actor} ·{" "}
                                    {labels[i.events[0].status]}
                                  </small>
                                </div>
                              ) : (
                                <span className="muted">
                                  아직 기록된 조치가 없습니다
                                </span>
                              )}
                            </td>
                            <td>
                              {i.active && (
                                <button
                                  className="table-detail"
                                  onClick={() => openAction(i.id, i.status)}
                                >
                                  조치 기록
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {impacts.some((i) => i.events.length > 0) && (
                  <div className="history">
                    <div className="history-title">조치 이력</div>
                    {impacts.flatMap((i) =>
                      i.events.map((e) => (
                        <div className="history-row" key={e.id}>
                          <span className="history-dot" />
                          <b>예약 #{i.reservation.id}</b>
                          <span>{e.note}</span>
                          <small>
                            {e.actor} · {labels[e.status]}
                          </small>
                        </div>
                      )),
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
