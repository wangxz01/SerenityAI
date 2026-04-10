import { expect, test } from "@playwright/test";

test("full success flow reaches the player", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "开始定制" }).click();

  await page.getByRole("button", { name: "下一步" }).click();
  await page.getByRole("button", { name: "下一步" }).click();
  await page.getByLabel("自由描述").fill("帮我做一段温柔的睡前呼吸冥想。");
  await page.getByRole("button", { name: "生成脚本" }).click();

  await expect(page.getByRole("button", { name: "确认并生成成品" })).toBeVisible();
  await page.getByRole("button", { name: "确认并生成成品" }).click();

  await expect(page.getByText("正在播放")).toBeVisible();
  await expect(page.getByTestId("ambient-background")).toBeVisible();
});

