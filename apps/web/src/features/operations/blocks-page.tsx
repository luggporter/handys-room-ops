"use client";
import { Button } from "@chakra-ui/react";
import { Icon } from "../../components/icon";
import { pretty } from "./display";
import type { OperationsState } from "./use-operations";

type Props = Pick<
  OperationsState,
  | "view"
  | "navigate"
  | "stats"
  | "data"
  | "error"
  | "form"
  | "action"
  | "refresh"
  | "filtered"
  | "search"
  | "setSearch"
  | "setView"
  | "selected"
  | "openBlock"
  | "blockStatusLabel"
  | "loading"
>;

export function BlocksPage({
  view,
  navigate,
  stats,
  data,
  error,
  form,
  action,
  refresh,
  filtered,
  search,
  setSearch,
  setView,
  selected,
  openBlock,
  blockStatusLabel,
  loading,
}: Props) {
  return (
    <>
      <header className="heading">
        <div>
          <div className="eyebrow">
            ROOM OPERATIONS /{" "}
            {view === "all"
              ? "전체 사용 중지"
              : view === "open"
                ? "수리 진행 중"
                : "예약 조치 필요한 객실"}
          </div>
          <h1 className="title">
            {view === "all"
              ? "객실 사용 중지 관리"
              : view === "open"
                ? "수리 진행 중인 객실"
                : "예약 조치가 필요한 객실"}
          </h1>
          <p className="subtitle">
            {view === "all"
              ? "사용 중지된 객실과 영향을 받는 예약을 확인하고 조치하세요."
              : view === "open"
                ? "아직 수리가 완료되지 않은 객실 이슈만 모아봅니다."
                : "영향받는 예약 중 아직 조치가 끝나지 않은 객실을 모아봅니다."}
          </p>
        </div>
        <Button colorScheme="brand" size="md" onClick={() => navigate("works")}>
          작업 관리로 이동
        </Button>
      </header>
      <div className="workflow-guide">
        <div className="workflow-lead">
          <span className="workflow-label">어떤 화면인가요?</span>
          <strong>
            객실에 문제가 생겼을 때,
            <br />
            예약 조치까지 한눈에
          </strong>
        </div>
        <div className="workflow-steps">
          <div>
            <span className="step-number">01</span>
            <span>
              <b>객실 사용 중지 등록</b>
              <small>고장 객실과 사용 불가 기간을 입력합니다</small>
            </span>
          </div>
          <span className="step-arrow">→</span>
          <div>
            <span className="step-number">02</span>
            <span>
              <b>영향 예약 확인</b>
              <small>같은 기간의 예약을 자동으로 찾습니다</small>
            </span>
          </div>
          <span className="step-arrow">→</span>
          <div>
            <span className="step-number">03</span>
            <span>
              <b>고객별 조치 기록</b>
              <small>연락과 대체 객실 안내를 기록합니다</small>
            </span>
          </div>
        </div>
      </div>
      <div className="overview-label">
        전체 운영 현황{" "}
        <span>아래 목록의 필터와 관계없이 전체 데이터를 보여줍니다.</span>
      </div>
      <div className="stats">
        {stats.map((x) => (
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
              <div className="stat-desc">{x.desc}</div>
            </div>
          </div>
        ))}
      </div>
      {error && !form.isOpen && !action.isOpen && (
        <div role="alert" className="error-box">
          {error}{" "}
          <button className="small-button" onClick={() => void refresh()}>
            다시 불러오기
          </button>
        </div>
      )}
      <section className="section">
        <div className="section-head">
          <div>
            <div className="section-title">
              {view === "all"
                ? "전체 사용 중지 목록"
                : view === "open"
                  ? "수리 진행 중인 객실 목록"
                  : "예약 조치가 필요한 객실 목록"}{" "}
              <span className="section-count">{filtered.length}</span>
              <span className="filter-context">
                {view === "all"
                  ? "전체"
                  : view === "open"
                    ? "수리 진행 중"
                    : "예약 조치 필요"}
              </span>
            </div>
            <div className="section-sub">
              {view === "pending"
                ? "미완료 예약이 하나 이상인 객실 이슈만 표시합니다."
                : "객실을 선택하면 상세 창에서 예약별 조치를 확인할 수 있습니다."}
            </div>
          </div>
          <div className="toolbar">
            <div className="search-wrap">
              <Icon name="search" size={16} />
              <input
                aria-label="객실 또는 사유 검색"
                placeholder="객실 번호, 사유 검색"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="목록 필터"
              className="filter-select"
              value={view}
              onChange={(e) =>
                setView(e.target.value as "all" | "open" | "pending")
              }
            >
              <option value="all">전체 이슈</option>
              <option value="open">수리 진행 중</option>
              <option value="pending">예약 조치 필요한 객실</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>객실 정보</th>
                <th>사용 중지 기간</th>
                <th>사용 중지 사유</th>
                <th>수리 상태</th>
                <th>영향 예약</th>
                <th>예약 조치</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => {
                const activeCount = b.impacts.filter((i) => i.active).length;
                const todo = b.impacts.filter(
                  (i) => i.active && i.status !== "DONE",
                ).length;
                return (
                  <tr
                    key={b.id}
                    className={b.id === selected ? "selected-row" : ""}
                    onClick={() => openBlock(b.id)}
                  >
                    <td>
                      <div className="room-cell">
                        <span className="room-icon">
                          <Icon name="bed" />
                        </span>
                        <div>
                          <strong>{b.room.number}호</strong>
                          <small>{b.room.type}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <b className="date-text">
                        {pretty(b.startDate)} <span>~</span> {pretty(b.endDate)}
                      </b>
                      <small className="date-sub">종료일 제외</small>
                    </td>
                    <td className="reason-cell">{b.reason}</td>
                    <td>
                      <span
                        className={
                          "badge " +
                          (b.status === "RESOLVED" ? "done" : "progress")
                        }
                      >
                        {blockStatusLabel(b)}
                      </span>
                    </td>
                    <td>
                      <strong>{activeCount}건</strong>
                    </td>
                    <td>
                      <span className={"badge " + (todo ? "warn" : "done")}>
                        {todo ? `조치 필요 ${todo}건` : "미완료 없음"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="table-detail"
                        onClick={(e) => {
                          e.stopPropagation();
                          openBlock(b.id);
                        }}
                      >
                        상세 보기
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {loading ? (
            <div className="empty">데이터를 불러오는 중입니다.</div>
          ) : filtered.length === 0 ? (
            <div className="empty">
              표시할 사용 중지 건이 없습니다.
              <br />
              검색어나 필터를 변경해 보세요.
            </div>
          ) : null}
        </div>
        <div className="table-footer">
          <span>
            총 <b>{filtered.length}</b>건의 객실 이슈
          </span>
          <span>날짜는 시작일 포함, 종료일 제외</span>
        </div>
      </section>
    </>
  );
}
