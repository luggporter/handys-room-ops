"use client";
import { useState } from "react";
import type { DashboardQuery } from "../generated/graphql";
const pretty = (d: string) => d.replaceAll("-", ".");
const labels: Record<string, string> = {
  CONFIRMED: "예약 확정",
  CANCELLED: "예약 취소",
  CHECKED_IN: "투숙 중",
  CHECKED_OUT: "퇴실",
};
export function ReservationsPage({
  data,
  showBlock,
}: {
  data: DashboardQuery | null;
  showBlock: (id: number) => void;
}) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("all");
  const rows = (data?.reservations ?? [])
    .map((r) => ({
      reservation: r,
      room: data?.rooms.find((room) => room.id === r.roomId),
      blocks: (data?.blocks ?? []).filter((b) =>
        b.impacts.some((i) => i.reservation.id === r.id && i.active),
      ),
    }))
    .filter(
      (row) =>
        `${row.reservation.guestName} ${row.reservation.id} ${row.room?.number ?? ""}`
          .toLowerCase()
          .includes(search.trim().toLowerCase()) &&
        (filter === "all" ||
          (filter === "affected" && row.blocks.length > 0) ||
          (filter === "confirmed" && row.reservation.status === "CONFIRMED") ||
          (filter === "cancelled" && row.reservation.status === "CANCELLED")),
    );
  return (
    <>
      <header className="heading">
        <div>
          <div className="eyebrow">ROOM OPERATIONS / RESERVATIONS</div>
          <h1 className="title">예약 목록</h1>
          <p className="subtitle">
            객실별 예약과 작업으로 영향을 받는 예약을 확인합니다.
          </p>
        </div>
      </header>
      <div className="reservation-explainer">
        <b>영향 예약은 어떻게 찾나요?</b>
        <span>
          작업에 선택된 객실의 예약 중, 작업 기간과 숙박 기간이 겹치는 취소되지
          않은 예약을 찾습니다. 취소 예약은 제외됩니다.
        </span>
      </div>
      <section className="section">
        <div className="section-head">
          <div>
            <div className="section-title">
              전체 예약 <span className="section-count">{rows.length}</span>
            </div>
            <div className="section-sub">
              예약은 데모 데이터이며 조회만 가능합니다.
            </div>
          </div>
          <div className="toolbar">
            <div className="search-wrap">
              <input
                aria-label="예약 검색"
                placeholder="예약번호, 고객명, 객실 번호"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="예약 목록 필터"
              className="filter-select"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">전체 예약</option>
              <option value="affected">영향받는 예약</option>
              <option value="confirmed">예약 확정</option>
              <option value="cancelled">예약 취소</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>예약 정보</th>
                <th>객실</th>
                <th>체크인</th>
                <th>체크아웃</th>
                <th>예약 상태</th>
                <th>작업 영향</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ reservation: r, room, blocks }) => (
                <tr key={r.id}>
                  <td>
                    <strong>예약 #{r.id}</strong>
                    <small className="date-sub">{r.guestName}</small>
                  </td>
                  <td>
                    {room ? `${room.number}호` : "미배정"}{" "}
                    <small className="date-sub">{room?.type}</small>
                  </td>
                  <td>{pretty(r.checkIn)}</td>
                  <td>{pretty(r.checkOut)}</td>
                  <td>
                    <span
                      className={
                        "badge " +
                        (r.status === "CANCELLED" ? "neutral" : "done")
                      }
                    >
                      {labels[r.status] ?? r.status}
                    </span>
                  </td>
                  <td>
                    {blocks.length ? (
                      blocks.map((b) => (
                        <button
                          className="room-link reservation-impact"
                          key={b.id}
                          onClick={() => showBlock(b.id)}
                        >
                          사용 중지 #{b.id} 보기 →
                        </button>
                      ))
                    ) : (
                      <span className="muted">영향 없음</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="empty">조건에 맞는 예약이 없습니다.</div>
          )}
        </div>
        <div className="table-footer">
          <span>
            총 <b>{rows.length}</b>건의 예약
          </span>
          <span>체크아웃일은 숙박 기간에서 제외됩니다.</span>
        </div>
      </section>
    </>
  );
}
