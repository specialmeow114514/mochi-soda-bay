// 把本文件复制为「你的名字.js」再改。每局会从文件第一行重新开始。
// 裁判每 0.05 秒给一个观测。不要导入库、读文件或自建循环。
let targetId = 0

function decide(s, api) {
  const cat = s.me
  // 水里仍然每拍收到观测。等倒计时归零再根据真实落点重选目标。
  if (cat.wet) return {run: 0, side: 0, jump: false, brace: false}
  // 小浮板托起时已经能操作。这里往已踩过的泊位靠，离板后重新找台。
  if (cat.rescue) {
    const b = cat.rescue
    targetId = b.id
    return {run: api.clamp(b.targetX - cat.x, -0.75, 0.75),
      side: api.clamp(b.targetZ - cat.z, -0.75, 0.75), jump: false, brace: false}
  }
  const pads = api.map.pads
  if (cat.foot >= 0) targetId = cat.foot

  const pad = pads[targetId]
  // 岔路的两块台共享一段 x。这里选较宽的右路，走左路时也要跳过另一块的编号。
  const next = pads[targetId + (pad.kind === 'fork' || pad.route === 1 ? 2 : 1)]
  let jump = false

  // 看当前台的尾沿，预留一点迟跳余地。连在一起的台面可以直接跑。
  if (cat.foot >= 0 && next && next.a > pad.b + 0.1 &&
      pad.b - cat.x < 1.35 && cat.vx > 4 && cat.canJump) {
    targetId = next.id
    jump = true
  }

  // s.rule 是本轮已翻开的规则。起跳速度、重力、api.hazard 都已应用规则。
  // 估算飞到下一块台面还要多久。横移筏会继续移动。
  const target = pads[targetId]
  const vy = jump ? cat.jumpSpeed : cat.vy
  const g = api.map.gravity
  let hang = 0
  for (let j = 0; j < 2; j++) {
    const y = api.pad(target.id, s.t + hang).y
    hang = api.flight(cat.y, vy, y) ?? Math.max(0, vy / g)
  }
  const deck = api.pad(targetId, s.t + hang, cat.x, cat.z)

  // 起步策略只看机关中心。试试 api.hazard(id, 时间) 预测旋杆和锤子，
  // 然后检查 s.body 和 s.links，尤其是 s.body[5] 的尾巴。
  for (const h of s.hazards) {
    const obstacle = api.map.hazards[h.id]
    if (!['bar', 'punch', 'pop'].includes(obstacle.kind)) continue
    const range = obstacle.x - cat.x
    if (range > 1.6 && range < 3 && cat.canJump) jump = true
  }

  // side 的正方向是猫的右手边。用实际反馈反打，落地后再刹车。
  const side = api.clamp((deck.z - cat.z) * 1.25 - 0.08*cat.vz
    - 0.11*cat.pushZ - deck.flow/api.map.sideSpeed, -1, 1)
  // s.others 给出前后 16 米内对手的实际位置。试着用速度预测追尾。
  // 保护期内双方不会互撞，过了保护期要同时看自己和对方的尾巴。
  const danger = cat.shield <= 0 && s.others.some(o =>
    !o.wet && !o.shield && Math.abs(o.z - cat.z) < 1.05 &&
    Math.abs(o.y - cat.y) < 0.7 && o.x > cat.x && o.x - cat.x < 3.3 &&
    cat.vx - o.vx > 4)
  const brace = cat.foot >= 0 && (cat.wobble > 0.48 || (danger && cat.edge > 1.6)) && !jump && !cat.late
  return {run: 1, side, jump, brace}
}
