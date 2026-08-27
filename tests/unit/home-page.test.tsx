import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/(public)/page";

describe("public home page", () => {
  it("offers magazine discovery and an accessible campsite search", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: /조용한 물가에서 맞이하는 저녁/ })).toBeInTheDocument();
    expect(screen.getByRole("search", { name: "캠핑장 검색" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "캠핑장 검색하기" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "지금, 가기 좋은 곳" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "물가 캠핑장 보기" })).toHaveAttribute("href", "/search?tag=%EB%AC%BC%EA%B0%80");
  });
});
