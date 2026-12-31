"use client";
import type { ReactNode } from "react";
import Image from "next/image";
import { Icon } from "../../components/icon";
import type { OperationsState } from "./use-operations";
type Props = Pick<OperationsState, "navItems" | "page" | "navigate"> & {
  children: ReactNode;
};
export function OperationsLayout({
  navItems,
  page,
  navigate,
  children,
}: Props) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <Image
            src="/brand/urbanstay-logo.svg"
            alt="urbanstay"
            width={112}
            height={30}
            priority
          />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="주요 메뉴">
          {navItems.map((n) => (
            <button
              key={n.id}
              className={
                "primary-nav-item " +
                (page === n.id || (page === "blocks" && n.id === "works")
                  ? "active"
                  : "")
              }
              aria-current={
                page === n.id || (page === "blocks" && n.id === "works")
                  ? "page"
                  : undefined
              }
              onClick={() => navigate(n.id)}
            >
              <Icon name={n.icon} />
              <span>{n.text}</span>
              {n.count !== null && <span className="nav-count">{n.count}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-info">
          <span className="sidebar-info-icon">
            <Icon name="building" />
          </span>
          <div>
            <b>데모 지점</b>
            <small>객실 운영 관리</small>
          </div>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <div>
            <span className="topbar-menu">
              <Icon name="menu" />
            </span>
            <span className="topbar-divider" />
            <span className="topbar-page">객실 운영</span>
            <span className="topbar-arrow">›</span>
            <span>
              {page === "overview"
                ? "운영 현황"
                : page === "blocks"
                  ? "객실 사용 중지"
                  : page === "works"
                    ? "수리 · 보수 · 점검"
                    : page === "reservations"
                      ? "예약 목록"
                      : "예약 조치 관리"}
            </span>
          </div>
          <div className="topbar-user">
            <span className="user-avatar">운</span>
            <div>
              <b>운영 담당자</b>
              <small>데모 계정</small>
            </div>
            <span className="topbar-arrow">⌄</span>
          </div>
        </div>
        <nav className="mobile-nav" aria-label="모바일 주요 메뉴">
          {navItems.map((n) => (
            <button
              key={n.id}
              className={
                page === n.id || (page === "blocks" && n.id === "works")
                  ? "active"
                  : ""
              }
              onClick={() => navigate(n.id)}
            >
              {n.text}
            </button>
          ))}
        </nav>
        <div className="content">
          {children}
          <p className="footnote">
            데모 데이터입니다. 예약 정보와 객실 재고는 자동으로 변경되지
            않습니다.
          </p>
        </div>
      </main>
    </div>
  );
}
