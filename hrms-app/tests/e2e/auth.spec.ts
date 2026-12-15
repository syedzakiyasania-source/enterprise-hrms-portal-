import { test, expect } from "@playwright/test";

test("Login page renders Sign In, Register, and Forgot Password", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Enterprise HRMS")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign In", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Register", exact: true })).toBeVisible();
  await expect(page.getByText("Forgot Password?")).toBeVisible();
});
