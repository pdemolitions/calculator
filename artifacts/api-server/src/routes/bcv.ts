import { Router } from "express";

const router = Router();

router.get("/bcv/rates", async (req, res) => {
  try {
    const [erResp, dolarResp] = await Promise.all([
      fetch("https://open.er-api.com/v6/latest/USD"),
      fetch("https://ve.dolarapi.com/v1/dolares"),
    ]);

    if (!erResp.ok) throw new Error("ExchangeRate API failed");
    const erData = (await erResp.json()) as {
      result: string;
      rates: Record<string, number>;
    };
    if (erData.result !== "success") throw new Error("Bad result from ExchangeRate API");

    const usdToVes = erData.rates["VES"];
    const eurToVes = erData.rates["VES"] / erData.rates["EUR"];
    if (!usdToVes) throw new Error("VES rate not found");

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
