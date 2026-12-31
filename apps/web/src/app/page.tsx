"use client";
import { WorkPage } from "./work-page";
import { ReservationsPage } from "./reservations-page";
import { useOperations } from "../features/operations/use-operations";
import { OperationsLayout } from "../features/operations/operations-layout";
import { BlocksPage } from "../features/operations/blocks-page";
import { OverviewPage } from "../features/operations/overview-page";
import { ActionsPage } from "../features/operations/actions-page";
import { BlockDetailModal } from "../features/operations/block-detail-modal";
import { BlockFormModal } from "../features/operations/block-form-modal";
import { ActionModal } from "../features/operations/action-modal";

export default function Home() {
  const state = useOperations();
  const { page, data, refresh, showBlock } = state;
  return (
    <>
      <OperationsLayout {...state}>
        {page === "works" ? (
          <WorkPage data={data} refresh={refresh} showBlock={showBlock} />
        ) : page === "reservations" ? (
          <ReservationsPage data={data} showBlock={showBlock} />
        ) : page === "blocks" ? (
          <BlocksPage {...state} />
        ) : page === "overview" ? (
          <OverviewPage {...state} />
        ) : (
          <ActionsPage {...state} />
        )}
      </OperationsLayout>
      <BlockDetailModal {...state} />
      <BlockFormModal {...state} />
      <ActionModal {...state} />
    </>
  );
}
