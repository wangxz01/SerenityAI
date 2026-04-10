import { expect, test } from "@playwright/test";

test("voice failure shows retry CTA and can recover", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "开始定制" }).click();

  await page.getByRole("button", { name: "下一步" }).click();
  await page.getByRole("button", { name: "下一步" }).click();
  await page
    .getByLabel("自由描述")
    .fill("__mock_voice_failure__ 帮我做一段温柔的睡前冥想。");
  await page.getByRole("button", { name: "生成脚本" }).click();

  await expect(page.getByRole("button", { name: "确认并生成成品" })).toBeVisible();
  await page.getByRole("button", { name: "确认并生成成品" }).click();

  const retryButton = page.getByRole("button", { name: "重试旁白生成" });
  await expect(retryButton).toBeVisible();
  await retryButton.click();

  await expect(page.getByText("正在播放")).toBeVisible();
});
