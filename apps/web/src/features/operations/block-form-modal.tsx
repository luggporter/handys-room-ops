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
  | "form"
  | "editing"
  | "roomId"
  | "setRoomId"
  | "data"
  | "start"
  | "setStart"
  | "end"
  | "setEnd"
  | "reason"
  | "setReason"
  | "error"
  | "busy"
  | "save"
>;

export function BlockFormModal({
  form,
  editing,
  roomId,
  setRoomId,
  data,
  start,
  setStart,
  end,
  setEnd,
  reason,
  setReason,
  error,
  busy,
  save,
}: Props) {
  return (
    <Modal isOpen={form.isOpen} onClose={form.onClose} isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          {editing ? "사용 중지 수정" : "사용 중지 등록"}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <p className="section-sub" style={{ marginBottom: 20 }}>
            입력한 기간에 영향을 받는 예약을 자동으로 찾습니다.
          </p>
          <div className="field-label">객실</div>
          <Select
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            isDisabled={editing}
            mb={4}
          >
            {data?.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.number}호 · {r.type}
              </option>
            ))}
          </Select>
          <div className="form-grid">
            <div>
              <div className="field-label">시작일</div>
              <Input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <div className="field-label">종료일 · 제외</div>
              <Input
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
          </div>
          <div className="field-label" style={{ marginTop: 16 }}>
            사용 중지 사유
          </div>
          <Textarea
            placeholder="예: 욕실 누수로 긴급 보수 필요"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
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
          <Button variant="ghost" mr={2} onClick={form.onClose}>
            취소
          </Button>
          <Button
            colorScheme="brand"
            isLoading={busy}
            onClick={() => void save()}
          >
            저장하기
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
