"use client";
import { Icon } from "../../components/icon";
import { labels, pretty } from "./display";
import type { OperationsState } from "./use-operations";

type Props = Pick<
  OperationsState,
  | "allActive"
  | "data"
  | "actionRows"
  | "actionFilter"
  | "setActionFilter"
  | "showBlock"
  | "openAction"
>;

export function ActionsPage({
  allActive,
  data,
  actionRows,
  actionFilter,
  setActionFilter,
  showBlock,
  openAction,
}: Props) {
  return (
    <>
      <header className="heading">
        <div>
          <div className="eyebrow">ROOM OPERATIONS / RESERVATIONS</div>
          <h1 className="title">예약 조치 관리</h1>
          <p className="subtitle">
            객실 사용 중지로 영향을 받는 예약을 고객별로 확인하고 조치합니다.
          </p>
        </div>
      </header>
      <div className="stats action-stats">
        {[
          {
            label: "작업별 영향 예약",
            value: allActive.length,
            icon: "reservations",
            color: "blue",
          },
          {
            label: "확인 필요",
            value: allActive.filter((i) => i.status === "NEEDS_ACTION").length,
            icon: "pending",
            color: "amber",
          },
          {
            label: "조치 중",
            value: allActive.filter((i) => i.status === "IN_PROGRESS").length,
            icon: "tools",
            color: "purple",
          },
          {
            label: "조치 완료",
            value: allActive.filter((i) => i.status === "DONE").length,
            icon: "reservations",
            color: "green",
          },
        ].map((x) => (
          <div className="stat" key={x.label}>
            <div className={"stat-icon " + x.color}>
              <Icon name={x.icon} size={22} />
            </div>
            <div className="stat-copy">
              <div className="stat-label">{x.label}</div>
              <div className="stat-value">
                {data ? x.value : "—"}
                <small> 건</small>
              </div>
            </div>
          </div>
        ))}
      </div>
      <section className="section">
        <div className="section-head">
          <div>
            <div className="section-title">
              영향 예약 목록{" "}
              <span className="section-count">{actionRows.length}</span>
            </div>
            <div className="section-sub">
              같은 예약이 여러 작업과 겹치면 작업별로 각각 표시됩니다.
            </div>
          </div>
          <select
            aria-label="예약 조치 필터"
            className="filter-select"
            value={actionFilter}
            onChange={(e) =>
              setActionFilter(e.target.value as "all" | "pending" | "done")
            }
          >
            <option value="all">전체 예약</option>
            <option value="pending">조치 미완료</option>
            <option value="done">조치 완료</option>
          </select>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>예약 정보</th>
                <th>객실</th>
                <th>숙박 기간</th>
                <th>사용 중지 사유</th>
                <th>조치 상태</th>
                <th>최근 조치</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {actionRows.map(({ block: b, impact: i }) => (
                <tr key={i.id}>
                  <td>
                    <strong>예약 #{i.reservation.id}</strong>
                    <small className="date-sub">
                      {i.reservation.guestName}
                    </small>
                  </td>
                  <td>
                    <button
                      className="room-link"
                      onClick={() => showBlock(b.id)}
                    >
                      {b.room.number}호
                    </button>
                  </td>
                  <td>
                    {pretty(i.reservation.checkIn)} ~{" "}
                    {pretty(i.reservation.checkOut)}
                  </td>
                  <td className="reason-cell">{b.reason}</td>
                  <td>
                    <span
                      className={
                        "badge " +
                        (i.status === "DONE"
                          ? "done"
                          : i.status === "IN_PROGRESS"
                            ? "progress"
                            : "warn")
                      }
                    >
                      {labels[i.status]}
                    </span>
                  </td>
                  <td>
                    {i.events.length ? (
                      <div className="latest-event">
                        {i.events[0].note}
                        <small>{i.events[0].actor}</small>
                      </div>
                    ) : (
                      <span className="muted">기록 없음</span>
                    )}
                  </td>
                  <td>
                    <button
                      className="table-detail"
                      onClick={() => openAction(i.id, i.status)}
                    >
                      조치 기록
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {actionRows.length === 0 && (
            <div className="empty">해당하는 예약이 없습니다.</div>
          )}
        </div>
        <div className="table-footer">
          <span>
            총 <b>{actionRows.length}</b>건의 예약
          </span>
          <span>예약은 자동으로 변경되지 않습니다.</span>
        </div>
      </section>
    </>
  );
}
