import { render, screen } from "@testing-library/react";
import HomePage from "@/app/page";

describe("HomePage", () => {
  it("renders the primary sleep CTA", () => {
    render(HomePage());
    expect(
      screen.getByRole("heading", { name: "为今晚生成一段只属于你的助眠冥想" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "开始定制" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "最近生成" })).toBeInTheDocument();
    expect(screen.getByText("10 分钟柔雾入睡")).toBeInTheDocument();
  });
});
