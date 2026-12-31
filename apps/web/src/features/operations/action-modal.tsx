"use client";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Button,
  Input,
  Select,
  Textarea,
} from "@chakra-ui/react";
import type { OperationsState } from "./use-operations";

type Props = Pick<
  OperationsState,
  | "action"
  | "status"
  | "setStatus"
  | "actor"
  | "setActor"
  | "note"
  | "setNote"
  | "error"
  | "busy"
  | "saveAction"
>;

export function ActionModal({
  action,
  status,
  setStatus,
  actor,
  setActor,
  note,
  setNote,
  error,
  busy,
  saveAction,
}: Props) {
  return (
    <Modal isOpen={action.isOpen} onClose={action.onClose} isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>예약 조치 기록</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <div className="field-label">조치 상태</div>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            mb={4}
          >
            <option value="NEEDS_ACTION">확인 필요</option>
            <option value="IN_PROGRESS">조치 중</option>
            <option value="DONE">조치 완료</option>
          </Select>
          <div className="field-label">담당자</div>
          <Input
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            mb={4}
          />
          <div className="field-label">조치 내용</div>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="예: 고객에게 대체 객실 안내 완료"
          />
          {error && (
            <p
              role="alert"
              style={{ color: "#b64b30", fontSize: 13, marginTop: 10 }}
            >
              {error}
            </p>
          )}
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" mr={2} onClick={action.onClose}>
            취소
          </Button>
          <Button
            colorScheme="brand"
            isLoading={busy}
            onClick={() => void saveAction()}
          >
            기록 저장
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
