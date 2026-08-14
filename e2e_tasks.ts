import { chromium } from "playwright";

const BASE = "http://localhost:3000";

async function main() {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage();

  // 登录
  await page.goto(BASE + "/login", { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', "yangqihui_2023@outlook.com");
  await page.fill('input[type="password"]', "Aa17673155711?!");
  await page.click('button[type="submit"]');
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);

  // 进 Tasks
  await page.goto(BASE + "/tasks", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  // 选 Work 账号（确保有 account_id）
  await page.click('button:has-text("Work")');
  await page.waitForTimeout(800);

  const ts = Date.now();

  // 1) 新增一条 Waiting 任务并填原因
  const waitingTitle = `等商家素材-${ts}`;
  await page.fill('input[placeholder="任务标题"]', waitingTitle);
  await page.selectOption("select >> nth=0", { label: "Waiting" });
  await page.waitForTimeout(400);
  await page.fill('input[placeholder="等待原因：在等商家 / 主管 / 素材 / 其他外部信息？"]', "在等商家提供产品图");
  await page.click('button:has-text("添加")');
  await page.waitForTimeout(1500);

  let body = await page.textContent("body");
  const waitingShown = body?.includes(waitingTitle) && body?.includes("在等商家提供产品图");
  console.log("① Waiting 任务及原因是否显示:", waitingShown);

  // 2) 新增一条关联 Content 的 To Do 任务
  // 先确保有一个 Work 下的 content（上一轮测试可能已有，这里直接选第一个关联选项）
  const todoTitle = `写脚本-${ts}`;
  await page.fill('input[placeholder="任务标题"]', todoTitle);
  await page.selectOption("select >> nth=0", { label: "To Do" });
  await page.waitForTimeout(300);
  // 关联内容下拉（第二个 select）
  const linkedOptions = await page.$$("select >> nth=1 option");
  if (linkedOptions.length > 1) {
    await page.selectOption("select >> nth=1", { index: 1 });
  }
  await page.click('button:has-text("添加")');
  await page.waitForTimeout(1500);

  body = await page.textContent("body");
  const todoShown = body?.includes(todoTitle);
  const linkedShown = body?.includes("↳ 关联：");
  console.log("② To Do 任务是否显示:", todoShown);
  console.log("③ 是否显示关联内容:", linkedShown);

  // 3) 切 Personal 应看不到 Work 的 waiting 任务
  await page.click('button:has-text("Personal")');
  await page.waitForTimeout(1000);
  body = await page.textContent("body");
  const isolated = !body?.includes(waitingTitle);
  console.log("④ Personal 下是否隔离 Work 任务:", isolated);

  await browser.close();
}

main().catch((e) => {
  console.error("测试异常:", e.message);
  process.exit(1);
});
