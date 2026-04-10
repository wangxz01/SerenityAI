import { expect, test } from "@playwright/test";

test("image failure falls back to the ambient mist background", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "开始定制" }).click();

  await page.getByRole("button", { name: "下一步" }).click();
  await page.getByRole("button", { name: "下一步" }).click();
  await page
    .getByLabel("自由描述")
    .fill("__mock_image_failure__ 帮我做一段像晨雾一样柔和的入睡冥想。");
  await page.getByRole("button", { name: "生成脚本" }).click();

  await expect(page.getByRole("button", { name: "确认并生成成品" })).toBeVisible();
  await page.getByRole("button", { name: "确认并生成成品" }).click();

  const background = page.getByTestId("ambient-background");
  await expect(page.getByText("正在播放")).toBeVisible();
  await expect(background).toHaveClass(/fallback/);
});

