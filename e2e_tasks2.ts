import { chromium } from "playwright";

const BASE = "http://localhost:3000";

async function main() {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage();

  await page.goto(BASE + "/login", { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', "yangqihui_2023@outlook.com");
  await page.fill('input[type="password"]', "Aa17673155711?!");
  await page.click('button[type="submit"]');
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);

  const ts = Date.now();

  // 先确保 Work 下有一条 content
  await page.goto(BASE + "/content", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.click('button:has-text("Work")');
  await page.waitForTimeout(600);
  const contentTitle = `关联用内容-${ts}`;
  await page.fill('input[placeholder="内容标题 / 主题"]', contentTitle);
  await page.selectOption("select", { index: 0 }); // 选账号下拉第一个=WORK（accounts[0]）
  await page.click('button:has-text("添加")');
  await page.waitForTimeout(1200);

  // 进 Tasks，Work 下新增关联任务
  await page.goto(BASE + "/tasks", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.click('button:has-text("Work")');
  await page.waitForTimeout(600);

  const todoTitle = `写脚本-${ts}`;
  await page.fill('input[placeholder="任务标题"]', todoTitle);
  await page.selectOption("select >> nth=0", { label: "To Do" });
  await page.waitForTimeout(300);
  const selects = page.locator("select");
  const selCount = await selects.count();
  console.log("页面 select 总数:", selCount);
  if (selCount > 1) {
    await selects.nth(1).selectOption({ index: 1 });
  }
  await page.click('button:has-text("添加")');
  await page.waitForTimeout(1500);

  const body = await page.textContent("body");
  console.log("① To Do 任务显示:", body?.includes(todoTitle));
  console.log("② 关联内容显示:", body?.includes("↳ 关联："));
  const dbg = body?.match(/\[debug\] [^\n]+/);
  console.log("DEBUG 行:", dbg?.[0]);

  await browser.close();
}

main().catch((e) => {
  console.error("测试异常:", e.message);
  process.exit(1);
});
