"use client";
import { useEffect, useState } from "react";
import { Button, Input, Select, Textarea } from "@chakra-ui/react";
import { GraphQLClient } from "graphql-request";
import {
  PreviewWorkDocument,
  CreateWorkDocument,
  UpdateWorkStatusDocument,
  type DashboardQuery,
  type PreviewWorkQuery,
} from "../generated/graphql";

const api = new GraphQLClient(
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:4407/graphql",
);
const kindLabels: Record<string, string> = {
  REPAIR: "수리",
  MAINTENANCE: "보수",
  INSPECTION: "점검",
};
const statusLabels: Record<string, string> = {
  PLANNED: "예정",
  IN_PROGRESS: "진행 중",
  COMPLETED: "완료",
};
const pretty = (d: string) => d.replaceAll("-", ".");
function message(e: unknown) {
  return e instanceof Error
    ? e.message.split(': {"response"')[0]
    : "요청을 처리하지 못했습니다.";
}
type Props = {
  data: DashboardQuery | null;
  refresh: () => Promise<void>;
  showBlock: (id: number) => void;
};

export function WorkPage({ data, refresh, showBlock }: Props) {
  const [creating, setCreating] = useState(false);
  const [kind, setKind] = useState("INSPECTION");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [roomIds, setRoomIds] = useState<number[]>([]);
  const [preview, setPreview] = useState<
    PreviewWorkQuery["previewWork"] | null
  >(null);
  const [previewFor, setPreviewFor] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [workFilter, setWorkFilter] = useState("all");
  const key = roomIds.join(",");
  const previewKey = `${key}|${start}|${end}`;
  const readyPreview = previewFor === previewKey ? preview : null;
  useEffect(() => {
    setPreview(null);
    if (
      !roomIds.length ||
      !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
      start >= end
    ) {
      setPreviewing(false);
      return;
    }
    let cancelled = false;
    setPreviewing(true);
    const timer = setTimeout(() => {
      api
        .request(PreviewWorkDocument, {
          roomIds,
          startDate: start,
          endDate: end,
        })
        .then((r) => {
          if (!cancelled) {
            setPreview(r.previewWork);
            setPreviewFor(previewKey);
            setError("");
          }
        })
        .catch((e) => {
          if (!cancelled) setError(message(e));
        })
        .finally(() => {
          if (!cancelled) setPreviewing(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, start, end]);
  function openForm() {
    setKind("INSPECTION");
    setStart("");
    setEnd("");
    setReason("");
    setRoomIds([]);
    setRoomSearch("");
    setError("");
    setCreating(true);
  }
  async function create() {
    if (!readyPreview || previewing) return;
    setBusy(true);
    setError("");
    try {
      await api.request(CreateWorkDocument, {
        roomIds,
        kind,
        startDate: start,
        endDate: end,
        reason,
      });
      await refresh();
      setCreating(false);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function changeStatus(id: number, version: number, status: string) {
    setBusy(true);
    setError("");
    try {
      await api.request(UpdateWorkStatusDocument, { id, version, status });
      await refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const selected = new Set(roomIds);
  const [roomSearch, setRoomSearch] = useState("");
  const rooms = (data?.rooms ?? [])
    .slice()
    .sort((a, b) => a.number.localeCompare(b.number, "ko", { numeric: true }));
  const visibleRooms = rooms.filter((room) =>
    `${room.number} ${room.type}`
      .toLowerCase()
      .includes(roomSearch.trim().toLowerCase()),
  );
  const floors = Array.from(
    new Set(
      visibleRooms.map((room) =>
        /^\d{3,}$/.test(room.number)
          ? String(Math.floor(Number(room.number) / 100))
          : "기타",
      ),
    ),
  );
  function toggleRooms(ids: number[]) {
    const allSelected = ids.every((id) => selected.has(id));
    setRoomIds(
      allSelected
        ? roomIds.filter((id) => !ids.includes(id))
        : Array.from(new Set([...roomIds, ...ids])),
    );
  }

  const rows = (data?.works ?? []).filter(
    (w) => workFilter === "all" || w.status === workFilter,
  );
  const legacy = (data?.blocks ?? []).filter((b) => b.workId == null);
  if (creating)
    return (
      <>
        <header className="heading">
          <div>
            <div className="eyebrow">ROOM OPERATIONS / NEW WORK</div>
            <h1 className="title">수리 · 보수 · 점검 등록</h1>
            <p className="subtitle">
              작업 내용과 영향을 받는 객실을 선택하면, 기존 예약을 미리 확인할
              수 있습니다.
            </p>
          </div>
          <Button variant="outline" onClick={() => setCreating(false)}>
            목록으로
          </Button>
        </header>
        <div className="work-layout">
          <section className="section work-form">
            <div className="section-head">
              <div>
                <div className="section-title">작업 정보</div>
                <div className="section-sub">
                  선택한 객실은 입력한 기간 동안 사용 중지됩니다.
                </div>
              </div>
            </div>
            <div className="work-form-body">
              <label className="form-field">
                <span className="field-label">작업 종류</span>
                <Select
                  aria-label="작업 종류"
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                >
                  <option value="REPAIR">수리</option>
                  <option value="MAINTENANCE">보수</option>
                  <option value="INSPECTION">점검</option>
                </Select>
              </label>
              <div className="form-grid">
                <label className="form-field">
                  <span className="field-label">시작일</span>
                  <Input
                    aria-label="작업 시작일"
                    type="date"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </label>
                <label className="form-field">
                  <span className="field-label">종료일 · 제외</span>
                  <Input
                    aria-label="작업 종료일"
                    type="date"
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </label>
              </div>
              <label className="form-field">
                <span className="field-label">작업 내용</span>
                <Textarea
                  aria-label="작업 내용"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="예: 12층 온수 설비 정기 점검"
                />
              </label>
              <div className="room-picker-heading">
                <div className="field-label">
                  작업 대상 객실{" "}
                  <span className="muted">
                    {roomIds.length}개 선택 / 전체 {rooms.length}개
                  </span>
                </div>
                <button
                  type="button"
                  className="room-picker-select"
                  disabled={!visibleRooms.length}
                  onClick={() =>
                    toggleRooms(visibleRooms.map((room) => room.id))
                  }
                >
                  {visibleRooms.length > 0 &&
                  visibleRooms.every((room) => selected.has(room.id))
                    ? "표시 객실 전체 해제"
                    : "표시 객실 전체 선택"}
                </button>
              </div>
              <Input
                aria-label="객실 검색"
                placeholder="객실 번호 또는 객실 유형 검색"
                value={roomSearch}
                onChange={(e) => setRoomSearch(e.target.value)}
                size="sm"
              />
              <div className="room-picker-list">
                {floors.map((floor) => {
                  const floorRooms = visibleRooms.filter(
                    (room) =>
                      (/^\d{3,}$/.test(room.number)
                        ? String(Math.floor(Number(room.number) / 100))
                        : "기타") === floor,
                  );
                  return (
                    <div className="room-floor" key={floor}>
                      <div className="room-floor-heading">
                        <b>{floor === "기타" ? "기타" : `${floor}층`}</b>
                        <button
                          type="button"
                          className="room-picker-select"
                          onClick={() =>
                            toggleRooms(floorRooms.map((room) => room.id))
                          }
                        >
                          {floorRooms.every((room) => selected.has(room.id))
                            ? "선택 해제"
                            : "이 층 선택"}
                        </button>
                      </div>
                      <div className="room-picker">
                        {floorRooms.map((room) => (
                          <label
                            className={
                              "room-option " +
                              (selected.has(room.id) ? "checked" : "")
                            }
                            key={room.id}
                          >
                            <input
                              type="checkbox"
                              checked={selected.has(room.id)}
                              onChange={(e) =>
                                setRoomIds(
                                  e.target.checked
                                    ? [...roomIds, room.id]
                                    : roomIds.filter((id) => id !== room.id),
                                )
                              }
                            />
                            <span>
                              <b>{room.number}호</b>
                              <small>{room.type}</small>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {!visibleRooms.length && (
                  <div className="empty">검색 결과가 없습니다.</div>
                )}
              </div>
              {error && (
                <div role="alert" className="error-box">
                  {error}
                </div>
              )}
              <div className="work-form-actions">
                <Button variant="ghost" onClick={() => setCreating(false)}>
                  취소
                </Button>
                <Button
                  colorScheme="brand"
                  isLoading={busy}
                  isDisabled={!readyPreview || previewing || !reason.trim()}
                  onClick={() => void create()}
                >
                  작업 등록
                </Button>
              </div>
            </div>
          </section>
          <section className="section preview-panel">
            <div className="section-head">
              <div>
                <div className="section-title">영향 예약 미리보기</div>
                <div className="section-sub">
                  취소 예약은 제외하며, 종료일은 포함하지 않습니다.
                </div>
              </div>
            </div>
            {previewing ? (
              <div className="empty">영향 예약을 확인하고 있습니다.</div>
            ) : !readyPreview ? (
              <div className="empty">
                작업 기간과 객실을 선택하면
                <br />
                영향받는 예약이 여기에 표시됩니다.
              </div>
            ) : (
              <div className="preview-body">
                <div className="preview-total">
                  <span>
                    선택 객실 <b>{readyPreview.length}</b>개
                  </span>
                  <strong>
                    영향 예약{" "}
                    {readyPreview.reduce(
                      (n, r) => n + r.reservations.length,
                      0,
                    )}
                    건
                  </strong>
                </div>
                {readyPreview.map((row) => (
                  <div className="preview-room" key={row.room.id}>
                    <div className="preview-room-title">
                      <b>
                        {row.room.number}호 <small>{row.room.type}</small>
                      </b>
                      <span className="badge">
                        예약 {row.reservations.length}건
                      </span>
                    </div>
                    {row.reservations.length ? (
                      row.reservations.map((r) => (
                        <div className="preview-reservation" key={r.id}>
                          <span>
                            예약 #{r.id} · {r.guestName}
                          </span>
                          <span>
                            {pretty(r.checkIn)} ~ {pretty(r.checkOut)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="muted">
                        이 기간에 영향을 받는 예약이 없습니다.
                      </p>
                    )}
                  </div>
                ))}
                <div className="preview-note">
                  등록해도 예약이나 객실 배정이 자동으로 변경되지 않습니다.
                </div>
              </div>
            )}
          </section>
        </div>
      </>
    );
  return (
    <>
      <header className="heading">
        <div>
          <div className="eyebrow">ROOM OPERATIONS / WORK</div>
          <h1 className="title">수리 · 보수 · 점검</h1>
          <p className="subtitle">
            예정된 작업과 영향을 받는 객실·예약을 관리합니다.
          </p>
        </div>
        <Button colorScheme="brand" onClick={openForm}>
          ＋ &nbsp; 작업 등록
        </Button>
      </header>
      {error && (
        <div role="alert" className="error-box">
          {error}
        </div>
      )}
      <div className="stats work-stats">
        {["PLANNED", "IN_PROGRESS", "COMPLETED"].map((status) => (
          <div className="stat" key={status}>
            <div className="stat-icon blue">
              {status === "PLANNED"
                ? "○"
                : status === "IN_PROGRESS"
                  ? "◷"
                  : "✓"}
            </div>
            <div>
              <div className="stat-label">{statusLabels[status]} 작업</div>
              <div className="stat-value">
                {data?.works.filter((w) => w.status === status).length ?? 0}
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
              등록된 작업 <span className="section-count">{rows.length}</span>
            </div>
            <div className="section-sub">
              여러 객실을 한 작업으로 묶어 관리합니다.
            </div>
          </div>
          <Select
            aria-label="작업 상태 필터"
            className="filter-select"
            value={workFilter}
            onChange={(e) => setWorkFilter(e.target.value)}
            width="150px"
            size="sm"
          >
            <option value="all">전체 상태</option>
            <option value="PLANNED">예정</option>
            <option value="IN_PROGRESS">진행 중</option>
            <option value="COMPLETED">완료</option>
          </Select>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>작업 종류</th>
                <th>작업 내용</th>
                <th>기간</th>
                <th>영향 객실</th>
                <th>영향 예약</th>
                <th>작업 상태</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => (
                <tr key={w.id}>
                  <td>
                    <strong>{kindLabels[w.kind]}</strong>
                  </td>
                  <td className="reason-cell">{w.reason}</td>
                  <td>
                    {pretty(w.startDate)} ~ {pretty(w.endDate)}
                  </td>
                  <td>
                    {w.blocks.map((b) => (
                      <button
                        className="room-link"
                        key={b.id}
                        onClick={() => showBlock(b.id)}
                      >
                        {b.room.number}호&nbsp;{" "}
                      </button>
                    ))}
                  </td>
                  <td>
                    {w.blocks.reduce(
                      (n, b) => n + b.impacts.filter((i) => i.active).length,
                      0,
                    )}
                    건
                  </td>
                  <td>
                    <Select
                      aria-label={`작업 ${w.id} 상태`}
                      value={w.status}
                      size="sm"
                      width="110px"
                      isDisabled={busy}
                      onChange={(e) =>
                        void changeStatus(w.id, w.version, e.target.value)
                      }
                    >
                      <option value="PLANNED">예정</option>
                      <option value="IN_PROGRESS">진행 중</option>
                      <option value="COMPLETED">완료</option>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="empty">
              등록된 작업이 없습니다. 작업 등록을 눌러 시작해 주세요.
            </div>
          )}
        </div>
      </section>
      {legacy.length > 0 && (
        <section className="section detail-section">
          <div className="section-head">
            <div>
              <div className="section-title">
                기존 객실 사용 중지 기록{" "}
                <span className="section-count">{legacy.length}</span>
              </div>
              <div className="section-sub">
                작업 종류가 없는 기존 기록도 그대로 확인할 수 있습니다.
              </div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>객실</th>
                  <th>사유</th>
                  <th>기간</th>
                  <th>상태</th>
                  <th>영향 예약</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {legacy.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.room.number}호</strong>
                    </td>
                    <td className="reason-cell">{b.reason}</td>
                    <td>
                      {pretty(b.startDate)} ~ {pretty(b.endDate)}
                    </td>
                    <td>
                      <span
                        className={
                          "badge " +
                          (b.status === "RESOLVED" ? "done" : "progress")
                        }
                      >
                        {b.status === "RESOLVED" ? "완료" : "진행 중"}
                      </span>
                    </td>
                    <td>{b.impacts.filter((i) => i.active).length}건</td>
                    <td>
                      <button
                        className="table-detail"
                        onClick={() => showBlock(b.id)}
                      >
                        상세 보기
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
