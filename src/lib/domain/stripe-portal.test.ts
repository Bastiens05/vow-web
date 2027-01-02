import { describe, expect, it } from "vitest";
import { groupPortalProducts, portalConfigurationFields, portalProductsInclude } from "./stripe-portal";

describe("portail Stripe", () => {
  it("propose les six prix, mensuels et annuels, sur trois produits", () => {
    const products = groupPortalProducts([
      { productId: "prod_e", priceId: "price_e_m" },
      { productId: "prod_e", priceId: "price_e_y" },
      { productId: "prod_p", priceId: "price_p_m" },
      { productId: "prod_p", priceId: "price_p_y" },
      { productId: "prod_s", priceId: "price_s_m" },
      { productId: "prod_s", priceId: "price_s_y" },
    ]);
    expect(products).toHaveLength(3);
    expect(products.every((product) => product.priceIds.length === 2)).toBe(true);
    expect(portalProductsInclude(products, ["price_e_m", "price_e_y", "price_p_m", "price_p_y", "price_s_m", "price_s_y"])).toBe(true);
    const fields = portalConfigurationFields(products);
    expect(fields.get("features[subscription_update][products][0][prices][1]")).toBe("price_e_y");
    expect(fields.get("features[subscription_update][products][2][prices][1]")).toBe("price_s_y");
  });
});
