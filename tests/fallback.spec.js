import { test, expect } from "@playwright/test";

test.use({ launchOptions: { args: ["--disable-webgl"] } });

test("navegador sem WebGL preserva a imagem alternativa e os serviços", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#scene-host")).toHaveAttribute(
    "data-status",
    "fallback",
  );
  await expect(
    page.getByRole("button", { name: "Satélite", exact: true }),
  ).toBeDisabled();
  await expect
    .poll(() =>
      page
        .locator(".scene-fallback")
        .evaluate((image) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  await expect(page.locator("#service-chapters .service-chapter")).toHaveCount(
    5,
  );
  await expect(
    page.getByRole("link", { name: "+55 (67) 98469-0022", exact: true }),
  ).toHaveAttribute("href", "https://wa.me/5567984690022");
});
