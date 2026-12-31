"use client";
import { useCallback, useEffect, useState } from "react";
import { useDisclosure } from "@chakra-ui/react";
import { GraphQLClient } from "graphql-request";
import {
  DashboardDocument,
  CreateBlockDocument,
  UpdateBlockDocument,
  UpdateBlockStatusDocument,
  UpdateImpactDocument,
  type DashboardQuery,
} from "../../generated/graphql";
const api = new GraphQLClient(
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:4407/graphql",
);
function getError(error: unknown) {
  return error instanceof Error
    ? error.message.split(': {"response"')[0]
    : "오류가 발생했습니다.";
}
export function useOperations() {
  const [data, setData] = useState<DashboardQuery | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [impactId, setImpactId] = useState<number | null>(null);
  const [status, setStatus] = useState("IN_PROGRESS");
  const [note, setNote] = useState("");
  const [actor, setActor] = useState("운영 담당자");
  const [view, setView] = useState<"all" | "open" | "pending">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState<
    "overview" | "blocks" | "actions" | "works" | "reservations"
  >("overview");
  const navigate = (
    next: "overview" | "blocks" | "actions" | "works" | "reservations",
  ) => {
    setPage(next);
    if (window.location.hash !== `#${next}`)
      window.history.pushState(null, "", `#${next}`);
  };
  useEffect(() => {
    const sync = () => {
      const key = window.location.hash.slice(1);
      if (
        key === "overview" ||
        key === "blocks" ||
        key === "actions" ||
        key === "works" ||
        key === "reservations"
      )
        setPage(key);
      else if (!key) setPage("overview");
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const [actionFilter, setActionFilter] = useState<"all" | "pending" | "done">(
    "all",
  );
  const form = useDisclosure(),
    action = useDisclosure(),
    detailDialog = useDisclosure();
  const refresh = useCallback(async () => {
    try {
      const result = await api.request(DashboardDocument);
      setData(result);
      setSelected((old) =>
        result.blocks.some((b) => b.id === old)
          ? old
          : (result.blocks.find(
              (b) =>
                b.status === "OPEN" &&
                b.impacts.some((i) => i.active && i.events.length > 0),
            )?.id ??
            result.blocks.find((b) => b.impacts.some((i) => i.active))?.id ??
            result.blocks[0]?.id ??
            null),
      );
      setError("");
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const block = data?.blocks.find((b) => b.id === selected),
    impacts = block?.impacts ?? [],
    active = impacts.filter((i) => i.active),
    pending = active.filter((i) => i.status !== "DONE");
  const allActive =
    data?.blocks.flatMap((b) => b.impacts.filter((i) => i.active)) ?? [];
  function openEdit() {
    if (!block) return;
    setEditing(true);
    setRoomId(String(block.roomId));
    setStart(block.startDate);
    setEnd(block.endDate);
    setReason(block.reason);
    setError("");
    form.onOpen();
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      let id: number;
      if (editing && block) {
        await api.request(UpdateBlockDocument, {
          id: block.id,
          version: block.version,
          startDate: start,
          endDate: end,
          reason,
        });
        id = block.id;
      } else {
        const res = await api.request(CreateBlockDocument, {
          roomId: Number(roomId),
          startDate: start,
          endDate: end,
          reason,
        });
        id = res.createBlock.id;
      }
      await refresh();
      setSelected(id);
      form.onClose();
    } catch (e) {
      setError(getError(e));
    } finally {
      setBusy(false);
    }
  }
  function openAction(id: number, current: string) {
    setImpactId(id);
    setStatus(current === "NEEDS_ACTION" ? "IN_PROGRESS" : current);
    setNote("");
    setError("");
    action.onOpen();
  }
  async function saveAction() {
    const impact = data?.blocks
      .flatMap((b) => b.impacts)
      .find((i) => i.id === impactId);
    if (!impact) return;
    setBusy(true);
    setError("");
    try {
      await api.request(UpdateImpactDocument, {
        id: impact.id,
        version: impact.version,
        status,
        note,
        actor,
      });
      await refresh();
      action.onClose();
    } catch (e) {
      setError(getError(e));
    } finally {
      setBusy(false);
    }
  }
  async function changeBlockStatus() {
    if (!block) return;
    setBusy(true);
    setError("");
    try {
      await api.request(UpdateBlockStatusDocument, {
        id: block.id,
        version: block.version,
        status: block.status === "OPEN" ? "RESOLVED" : "OPEN",
      });
      await refresh();
    } catch (e) {
      setError(getError(e));
    } finally {
      setBusy(false);
    }
  }
  const blockInProgress = (b: DashboardQuery["blocks"][number]) =>
    b.workId
      ? data?.works.find((w) => w.id === b.workId)?.status === "IN_PROGRESS"
      : b.status === "OPEN";
  const blockStatusLabel = (b: DashboardQuery["blocks"][number]) =>
    b.workId
      ? ({
          PLANNED: "작업 예정",
          IN_PROGRESS: "작업 진행 중",
          COMPLETED: "작업 완료",
        }[data?.works.find((w) => w.id === b.workId)?.status ?? ""] ??
        "작업 상태 확인")
      : b.status === "RESOLVED"
        ? "완료"
        : "진행 중";
  const filtered = (data?.blocks ?? []).filter((b) => {
    const match = `${b.room.number} ${b.room.type} ${b.reason}`
      .toLowerCase()
      .includes(search.toLowerCase().trim());
    return (
      match &&
      (view === "all" ||
        (view === "open" && blockInProgress(b)) ||
        (view === "pending" &&
          b.impacts.some((i) => i.active && i.status !== "DONE")))
    );
  });
  useEffect(() => {
    if (filtered.length && !filtered.some((b) => b.id === selected))
      setSelected(filtered[0].id);
    else if (!filtered.length && selected !== null) setSelected(null);
  }, [data, view, search, selected]);
  const stats = [
    {
      label: "전체 사용 중지",
      value: data?.blocks.length ?? 0,
      desc: "등록된 객실 이슈",
      icon: "rooms",
      color: "blue",
    },
    {
      label: "수리 진행 중",
      value: data?.blocks.filter(blockInProgress).length ?? 0,
      desc: "시설 확인이 필요한 이슈",
      icon: "tools",
      color: "amber",
    },
    {
      label: "영향 예약 조치",
      value: allActive.length,
      desc: "작업별로 겹치는 예약 조치 건",
      icon: "reservations",
      color: "purple",
    },
    {
      label: "예약 조치 필요",
      value: allActive.filter((i) => i.status !== "DONE").length,
      desc: "안내 또는 확인이 필요한 예약",
      icon: "pending",
      color: "green",
    },
  ];
  const navItems = [
    { id: "overview" as const, icon: "rooms", text: "운영 현황", count: null },
    {
      id: "works" as const,
      icon: "tools",
      text: "수리 · 보수 · 점검",
      count: data?.works.filter((w) => w.status !== "COMPLETED").length ?? 0,
    },
    {
      id: "reservations" as const,
      icon: "reservations",
      text: "예약 목록",
      count: data?.reservations.length ?? 0,
    },
    {
      id: "actions" as const,
      icon: "pending",
      text: "예약 조치 관리",
      count: allActive.filter((i) => i.status !== "DONE").length,
    },
  ];
  const actionRows = (data?.blocks ?? [])
    .flatMap((b) =>
      b.impacts.filter((i) => i.active).map((i) => ({ block: b, impact: i })),
    )
    .filter(
      (row) =>
        actionFilter === "all" ||
        (actionFilter === "pending" && row.impact.status !== "DONE") ||
        (actionFilter === "done" && row.impact.status === "DONE"),
    );
  function openBlock(id: number) {
    setSelected(id);
    detailDialog.onOpen();
  }
  function showBlock(id: number) {
    setView("all");
    setSearch("");
    openBlock(id);
  }
  return {
    data,
    selected,
    error,
    loading,
    busy,
    editing,
    roomId,
    setRoomId,
    start,
    setStart,
    end,
    setEnd,
    reason,
    setReason,
    status,
    setStatus,
    note,
    setNote,
    actor,
    setActor,
    view,
    setView,
    search,
    setSearch,
    page,
    navigate,
    actionFilter,
    setActionFilter,
    form,
    action,
    detailDialog,
    refresh,
    block,
    impacts,
    active,
    pending,
    allActive,
    openEdit,
    save,
    openAction,
    saveAction,
    changeBlockStatus,
    blockInProgress,
    blockStatusLabel,
    filtered,
    stats,
    navItems,
    actionRows,
    openBlock,
    showBlock,
  };
}
export type OperationsState = ReturnType<typeof useOperations>;
