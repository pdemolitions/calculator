import { Router } from "express";

const router = Router();

router.get("/bcv/rates", async (req, res) => {
  try {
    const [usdResp, eurResp, dolarResp] = await Promise.all([
      fetch("https://open.er-api.com/v6/latest/USD"),
      fetch("https://api.exchangerate-api.com/v4/latest/EUR"),
      fetch("https://ve.dolarapi.com/v1/dolares"),
    ]);

    if (!usdResp.ok) throw new Error("ExchangeRate API (USD) failed");
    if (!eurResp.ok) throw new Error("ExchangeRate API (EUR) failed");

    const usdData = (await usdResp.json()) as {
      result: string;
      rates: Record<string, number>;
    };
    if (usdData.result !== "success") throw new Error("Bad result from ExchangeRate API");

    const eurData = (await eurResp.json()) as {
      rates: Record<string, number>;
    };

    const usdToVes = usdData.rates["VES"];
    const eurToVes = eurData.rates["VES"];

    if (!usdToVes) throw new Error("VES (USD) rate not found");
    if (!eurToVes) throw new Error("VES (EUR) rate not found");

    let paralelo: number | null = null;
    if (dolarResp.ok) {
      try {
        const dolarData = (await dolarResp.json()) as Array<{
          nombre: string;
          promedio: number;
        }>;
        const paraleloEntry = dolarData.find((d) => d.nombre === "Paralelo");
        if (paraleloEntry) paralelo = paraleloEntry.promedio;
      } catch {
        // ignore, paralelo is optional
      }
    }

    res.json({ usd: usdToVes, eur: eurToVes, paralelo });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch BCV rates");
    res.status(502).json({ error: "No se pudo obtener las tasas." });
  }
});

export default router;
