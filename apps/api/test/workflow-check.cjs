const assert = require("node:assert/strict");
const mysql = require("mysql2/promise");
const url = process.env.API_URL || "http://127.0.0.1:4407/graphql";
async function gql(query, variables = {}) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  return r.json();
}
async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3317),
    user: process.env.DB_USER || "roomops",
    password: process.env.DB_PASSWORD || "roomops",
    database: process.env.DB_NAME || "room_ops",
    allowPublicKeyRetrieval: true,
  });
  const roomIds = [];
  let workId;
  try {
    const unique = Date.now().toString(36);
    for (let i = 0; i < 2; i++) {
      const [r] = await db.execute(
        "INSERT INTO room (number,type) VALUES (?,?)",
        [`T${unique}${i}`, "테스트"],
      );
      roomIds.push(r.insertId);
    }
    for (const r of [
      [roomIds[0], "테스트A", "2032-01-01", "2032-01-03", "CONFIRMED"],
      [roomIds[1], "테스트B", "2032-01-02", "2032-01-04", "CONFIRMED"],
      [roomIds[0], "취소", "2032-01-02", "2032-01-03", "CANCELLED"],
      [roomIds[1], "경계", "2032-01-04", "2032-01-05", "CONFIRMED"],
    ])
      await db.execute(
        "INSERT INTO reservation (roomId,guestName,checkIn,checkOut,status) VALUES (?,?,?,?,?)",
        r,
      );
    const preview = `query($ids:[Int!]!,$start:String!,$end:String!){previewWork(roomIds:$ids,startDate:$start,endDate:$end){room{id} reservations{id status}}}`;
    const variables = { ids: roomIds, start: "2032-01-02", end: "2032-01-04" };
    const check = await gql(preview, variables);
    assert.ifError(check.errors);
    assert.equal(check.data.previewWork.length, 2);
    assert.deepEqual(
      check.data.previewWork.map((r) => r.reservations.length),
      [1, 1],
    );
    const invalid = await gql(preview, {
      ...variables,
      ids: [roomIds[0], 2147483647],
    });
    assert(invalid.errors);
    const create = `mutation($ids:[Int!]!){createWork(roomIds:$ids,kind:"INSPECTION",startDate:"2032-01-02",endDate:"2032-01-04",reason:"테스트 작업"){id version status blocks{id workId impacts{id}}}}`;
    const created = await gql(create, { ids: roomIds });
    assert.ifError(created.errors);
    workId = created.data.createWork.id;
    assert.equal(created.data.createWork.blocks.length, 2);
    assert.equal(
      created.data.createWork.blocks.reduce((n, b) => n + b.impacts.length, 0),
      2,
    );
    assert.equal(created.data.createWork.status, "PLANNED");
    const update = `mutation($id:Int!,$version:Int!,$status:String!){updateWorkStatus(id:$id,version:$version,status:$status){version status blocks{status}}}`;
    const updated = await gql(update, {
      id: workId,
      version: 1,
      status: "COMPLETED",
    });
    assert.ifError(updated.errors);
    assert(
      updated.data.updateWorkStatus.blocks.every(
        (b) => b.status === "RESOLVED",
      ),
    );
    const stale = await gql(update, {
      id: workId,
      version: 1,
      status: "IN_PROGRESS",
    });
    assert(stale.errors, "동시 수정 충돌이 감지되어야 합니다");
    const grouped = created.data.createWork.blocks[0];
    const bad = await gql(
      `mutation($id:Int!){updateBlockStatus(id:$id,version:1,status:"RESOLVED"){id}}`,
      { id: grouped.id },
    );
    assert(bad.errors, "묶인 작업의 개별 객실 상태를 수정하면 안 됩니다");
    console.log(
      "작업 통합 검증 통과: 복수 객실, 취소·경계 제외, 작업 생성, 상태 전파, 버전 충돌",
    );
  } finally {
    if (workId) {
      await db.execute(
        "DELETE FROM action_event WHERE impactId IN (SELECT i.id FROM impact i JOIN room_block b ON i.blockId=b.id WHERE b.workId=?)",
        [workId],
      );
      await db.execute(
        "DELETE FROM impact WHERE blockId IN (SELECT id FROM room_block WHERE workId=?)",
        [workId],
      );
      await db.execute("DELETE FROM room_block WHERE workId=?", [workId]);
      await db.execute("DELETE FROM work_order WHERE id=?", [workId]);
    }
    for (const id of roomIds) {
      await db.execute("DELETE FROM reservation WHERE roomId=?", [id]);
      await db.execute("DELETE FROM room WHERE id=?", [id]);
    }
    await db.end();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
