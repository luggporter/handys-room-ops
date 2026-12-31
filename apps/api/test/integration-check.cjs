const assert = require("node:assert/strict");
const mysql = require("mysql2/promise");
const endpoint = process.env.API_URL || "http://127.0.0.1:4407/graphql";
async function gql(query, variables = {}) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.json();
  return body;
}
async function main() {
  const query = `query { rooms { id number } blocks { id roomId startDate endDate reason version impacts { id active status version reservation { id status } events { note } } } }`;
  const initial = await gql(query);
  assert.ifError(initial.errors);
  const sample = initial.data.blocks.find(
    (b) => b.reason === "욕실 누수로 긴급 보수가 필요합니다.",
  );
  assert(
    sample && sample.impacts.length === 2,
    "샘플은 취소 예약을 제외하고 2건이 겹쳐야 합니다",
  );
  const room = initial.data.rooms.find((r) => r.number === "1203");
  const create = `mutation($roomId:Int!,$startDate:String!,$endDate:String!,$reason:String!){createBlock(roomId:$roomId,startDate:$startDate,endDate:$endDate,reason:$reason){id version impacts{id version status active}}}`;
  const made = await gql(create, {
    roomId: room.id,
    startDate: sample.startDate,
    endDate: sample.endDate,
    reason: "통합 검증용 사용 중지",
  });
  assert.ifError(made.errors);
  const block = made.data.createBlock;
  assert.equal(block.impacts.length, 2);
  const repair = `mutation($id:Int!,$version:Int!,$status:String!){updateBlockStatus(id:$id,version:$version,status:$status){status version impacts{active status}}}`;
  const repaired = await gql(repair, {
    id: block.id,
    version: 1,
    status: "RESOLVED",
  });
  assert.ifError(repaired.errors);
  assert.equal(repaired.data.updateBlockStatus.status, "RESOLVED");
  assert.equal(
    repaired.data.updateBlockStatus.impacts.filter(
      (i) => i.active && i.status === "NEEDS_ACTION",
    ).length,
    2,
    "수리 완료와 고객 조치는 별개입니다",
  );
  const mutation = `mutation($id:Int!,$version:Int!,$status:String!,$note:String!,$actor:String!){updateImpact(id:$id,version:$version,status:$status,note:$note,actor:$actor){id version status events{note}}}`;
  const input = {
    id: block.impacts[0].id,
    version: 1,
    status: "DONE",
    note: "안내 완료",
    actor: "검증 담당자",
  };
  const [one, two] = await Promise.all([
    gql(mutation, input),
    gql(mutation, input),
  ]);
  assert.equal(
    [one, two].filter((x) => x.data?.updateImpact).length,
    1,
    "동시 조치는 하나만 성공해야 합니다",
  );
  assert.equal([one, two].filter((x) => x.errors).length, 1);
  const edit = `mutation($id:Int!,$version:Int!,$startDate:String!,$endDate:String!,$reason:String!){updateBlock(id:$id,version:$version,startDate:$startDate,endDate:$endDate,reason:$reason){id impacts{id active status events{note}}}}`;
  const changed = await gql(edit, {
    id: block.id,
    version: 2,
    startDate: "2099-01-01",
    endDate: "2099-01-02",
    reason: "통합 검증용 기간 변경",
  });
  assert.ifError(changed.errors);
  const retained = changed.data.updateBlock.impacts.find(
    (i) => i.id === input.id,
  );
  assert.equal(retained.active, false);
  assert.equal(retained.events[0].note, "안내 완료");
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3317),
    user: process.env.DB_USER || "roomops",
    password: process.env.DB_PASSWORD || "roomops",
    database: process.env.DB_NAME || "room_ops",
    allowPublicKeyRetrieval: true,
  });
  try {
    await db.beginTransaction();
    await db.execute(
      "DELETE FROM action_event WHERE impactId IN (SELECT id FROM impact WHERE blockId = ?)",
      [block.id],
    );
    await db.execute("DELETE FROM impact WHERE blockId = ?", [block.id]);
    await db.execute("DELETE FROM room_block WHERE id = ?", [block.id]);
    await db.commit();
  } finally {
    await db.end();
  }
  console.log(
    "통합 검증 통과: 취소 제외, 수리·예약 조치 분리, 동시 수정 충돌, 기간 변경 후 이력 보존",
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
