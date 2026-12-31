"use client";
import { Button } from "@chakra-ui/react";
import { Icon } from "../../components/icon";
import { labels } from "./display";
import type { OperationsState } from "./use-operations";

type Props = Pick<
  OperationsState,
  | "navigate"
  | "stats"
  | "data"
  | "setView"
  | "blockInProgress"
  | "showBlock"
  | "allActive"
>;

export function OverviewPage({
  navigate,
  stats,
  data,
  setView,
  blockInProgress,
  showBlock,
  allActive,
}: Props) {
  return (
    <>
      <header className="heading">
        <div>
          <div className="eyebrow">ROOM OPERATIONS / OVERVIEW</div>
          <h1 className="title">운영 현황</h1>
          <p className="subtitle">
            객실 이슈와 고객 예약 조치 현황을 한눈에 살펴보세요.
          </p>
        </div>
        <Button colorScheme="brand" onClick={() => navigate("works")}>
          ＋ &nbsp; 작업 관리
        </Button>
      </header>
      <div className="overview-label">
        전체 운영 현황 <span>데모 지점에 등록된 전체 이슈 기준입니다.</span>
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
      <div className="overview-grid">
        <section className="section">
          <div className="section-head">
            <div>
              <div className="section-title">확인이 필요한 객실</div>
              <div className="section-sub">
                수리가 진행 중인 객실의 예약 영향을 확인하세요.
              </div>
            </div>
            <button
              className="outline-button"
              onClick={() => {
                setView("open");
                navigate("blocks");
              }}
            >
              전체 보기 →
            </button>
          </div>
          <div className="overview-list">
            {(data?.blocks ?? [])
              .filter(blockInProgress)
              .slice(0, 5)
              .map((b) => (
                <button
                  className="overview-row"
                  key={b.id}
                  onClick={() => showBlock(b.id)}
                >
                  <span className="room-icon">
                    <Icon name="bed" />
                  </span>
                  <span className="overview-row-main">
                    <b>
                      {b.room.number}호 · {b.room.type}
                    </b>
                    <small>{b.reason}</small>
                  </span>
                  <span className="badge warn">
                    조치 필요{" "}
                    {
                      b.impacts.filter((i) => i.active && i.status !== "DONE")
                        .length
                    }
                    건
                  </span>
                </button>
              ))}
            {data && !data.blocks.some(blockInProgress) && (
              <div className="empty">진행 중인 수리 이슈가 없습니다.</div>
            )}
          </div>
        </section>
        <section className="section">
          <div className="section-head">
            <div>
              <div className="section-title">예약 조치 현황</div>
              <div className="section-sub">
                작업별 예약 조치의 처리 단계별 건수입니다.
              </div>
            </div>
          </div>
          <div className="summary-list">
            {["NEEDS_ACTION", "IN_PROGRESS", "DONE"].map((status) => (
              <div key={status}>
                <span
                  className={
                    "status-dot " +
                    (status === "DONE"
                      ? "done"
                      : status === "IN_PROGRESS"
                        ? "progress"
                        : "warn")
                  }
                />
                <span>{labels[status]}</span>
                <strong>
                  {allActive.filter((i) => i.status === status).length}건
                </strong>
              </div>
            ))}
            <button
              className="summary-link"
              onClick={() => navigate("actions")}
            >
              예약별 조치 관리하기 →
            </button>
          </div>
        </section>
      </div>
      <section className="section overview-help">
        <div className="section-title">이 도구는 어떻게 사용하나요?</div>
        <div className="help-steps">
          <div>
            <span>01</span>
            <b>객실 사용 중지 등록</b>
            <small>고장 객실과 사용 불가 기간을 입력합니다.</small>
          </div>
          <div>
            <span>02</span>
            <b>영향 예약 확인</b>
            <small>같은 기간의 예약을 자동으로 찾습니다.</small>
          </div>
          <div>
            <span>03</span>
            <b>고객별 조치 기록</b>
            <small>연락과 대체 객실 안내를 기록합니다.</small>
          </div>
        </div>
      </section>
    </>
  );
}
