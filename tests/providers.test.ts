import crypto from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildEntryUrl,
  getProvider,
  parsePostback,
  parseProviderSurveyRows,
  verifySignature,
} from "@/lib/providers";

const SAVED_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...SAVED_ENV };
});

function setupCpxEnv() {
  process.env.PROVIDERS = "cpx";
  process.env.PROVIDER_CPX_LABEL = "CPX Research";
  process.env.PROVIDER_CPX_PUBLISHER_ID = "35940";
  process.env.PROVIDER_CPX_SECRET = "test-cpx-secret-123";
  process.env.PROVIDER_CPX_ENTRY_URL =
    "https://offers.cpx-research.com/index.php?app_id={publisherId}&ext_user_id={userId}&secure_hash={entryHash}&subid_1={txId}";
  process.env.PROVIDER_CPX_ENTRY_HASH_MODE = "md5";
  process.env.PROVIDER_CPX_ENTRY_HASH_TEMPLATE = "{userId}-{secret}";
  process.env.PROVIDER_CPX_SIG_MODE = "md5";
  process.env.PROVIDER_CPX_SIG_PARAM = "hash";
  process.env.PROVIDER_CPX_SIG_TEMPLATE = "{trans_id}-{secret}";
  process.env.PROVIDER_CPX_P_TXID = "sub_id";
  process.env.PROVIDER_CPX_P_PAYOUT = "amount_usd";
  process.env.PROVIDER_CPX_P_STATUS = "status";
  process.env.PROVIDER_CPX_STATUS_OK = "1";
  process.env.PROVIDER_CPX_STATUS_REVERSE = "2,-2";
}

describe("CPX Research provider integration", () => {
  it("builds CPX entry URL with md5(userId-secret) without leaking secret", () => {
    setupCpxEnv();
    const cpx = getProvider("cpx");
    expect(cpx).not.toBeNull();

    const url = buildEntryUrl(cpx!, {
      txId: "tx_abc123",
      userId: 42,
      surveyId: 9,
      externalId: "wall",
      country: "US",
      ip: "1.2.3.4",
    });

    const expectedHash = crypto
      .createHash("md5")
      .update("42-test-cpx-secret-123")
      .digest("hex");

    expect(url).toContain("app_id=35940");
    expect(url).toContain("ext_user_id=42");
    expect(url).toContain(`secure_hash=${expectedHash}`);
    expect(url).toContain("subid_1=tx_abc123");
    expect(url).not.toContain("test-cpx-secret-123");
  });

  it("verifies valid CPX postback signature and rejects tampered ones", () => {
    setupCpxEnv();
    const cpx = getProvider("cpx")!;
    const transId = "cpx_txn_999";
    const goodHash = crypto
      .createHash("md5")
      .update(`${transId}-test-cpx-secret-123`)
      .digest("hex");

    const goodParams = new URLSearchParams({
      status: "1",
      trans_id: transId,
      sub_id: "tx_abc123",
      amount_usd: "1.45",
      hash: goodHash,
    });
    expect(verifySignature(cpx, goodParams)).toBe(true);

    const parsed = parsePostback(cpx, goodParams);
    expect(parsed).toEqual({
      txId: "tx_abc123",
      providerTxId: transId,
      kind: "complete",
      payoutCents: 145,
      rawStatus: "1",
    });

    const badParams = new URLSearchParams(goodParams);
    badParams.set("hash", "deadbeef");
    expect(verifySignature(cpx, badParams)).toBe(false);
  });

  it("parses CPX -2 reversal status", () => {
    setupCpxEnv();
    const cpx = getProvider("cpx")!;
    const params = new URLSearchParams({
      status: "-2",
      trans_id: "cpx_txn_999",
      sub_id: "tx_abc123",
      amount_usd: "1.45",
    });
    expect(parsePostback(cpx, params).kind).toBe("reversal");
  });

  it("parses and sorts live survey rows cleanly", () => {
    const parsed = parseProviderSurveyRows([
      {
        id: "101",
        href_new: "https://offers.cpx-research.com/s/101",
        payout_publisher_usd: "0.80",
        loi: "12",
        statistics_rating_avg: "4.2",
        statistics_rating_count: "18",
        conversion_rate: "34",
        top: "0",
      },
      {
        id: "102",
        href_new: "https://offers.cpx-research.com/s/102",
        payout_publisher_usd: "1.50",
        loi: "8",
        top: "1",
      },
      {
        id: "bad",
        href: "javascript:alert(1)",
      },
    ]);

    expect(parsed).toHaveLength(2);
    expect(parsed[0].externalId).toBe("102");
    expect(parsed[0].top).toBe(true);
    expect(parsed[0].cpiCents).toBe(150);
    expect(parsed[1].ratingAvg).toBe(4.2);
    expect(parsed[1].conversionRate).toBe(34);
  });
});
