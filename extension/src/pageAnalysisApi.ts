import { sendDashboardApiMessage } from "./dashboardApi";

interface CapturedPage {
  source_url: string;
  source_title: string;
  content: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function getSavedPageAnalysis(
  sourceUrl: string,
): Promise<string | null> {
  const response = await sendDashboardApiMessage({
    type: "GET_WEB_PAGE_ANALYSIS",
    sourceUrl,
  });
  if (
    !isRecord(response) ||
    response.success !== true ||
    !isRecord(response.data)
  ) {
    const data =
      isRecord(response) && isRecord(response.data) ? response.data : null;
    throw new Error(
      data && typeof data.detail === "string"
        ? data.detail
        : "Could not load the saved page analysis.",
    );
  }
  if (response.data.analysis === null) return null;
  if (
    typeof response.data.analysis !== "string" ||
    !response.data.analysis.trim()
  ) {
    throw new Error("The saved page analysis response was invalid.");
  }
  return response.data.analysis;
}

export async function captureCurrentPageContent(
  sourceUrl: string,
): Promise<CapturedPage> {
  if (typeof chrome === "undefined" || !chrome.runtime?.id) {
    throw new Error("Open this workspace from the browser extension.");
  }
  const response: unknown = await new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: "CAPTURE_PAGE_CONTENT", sourceUrl },
      (result: unknown) => {
        const runtimeError = chrome.runtime.lastError;
        if (runtimeError) {
          reject(new Error(runtimeError.message || "Page capture failed."));
          return;
        }
        resolve(result);
      },
    );
  });
  if (!isRecord(response) || response.success !== true || !isRecord(response.data)) {
    throw new Error(
      isRecord(response) && typeof response.error === "string"
        ? response.error
        : "Could not capture readable page content.",
    );
  }
  const data = response.data;
  if (
    data.source_url !== sourceUrl ||
    typeof data.source_title !== "string" ||
    typeof data.content !== "string" ||
    !data.content.trim()
  ) {
    throw new Error("The page capture returned invalid content.");
  }
  return {
    source_url: data.source_url,
    source_title: data.source_title,
    content: data.content,
  };
}

export async function analyzeCapturedPage(
  page: CapturedPage,
): Promise<string> {
  const response = await sendDashboardApiMessage({
    type: "ANALYZE_WEB_PAGE",
    data: page,
  });
  if (
    !isRecord(response) ||
    response.success !== true ||
    !isRecord(response.data) ||
    typeof response.data.analysis !== "string" ||
    !response.data.analysis.trim()
  ) {
    const data = isRecord(response) && isRecord(response.data)
      ? response.data
      : null;
    throw new Error(
      data && typeof data.detail === "string"
        ? data.detail
        : "The AI service could not analyze this page.",
    );
  }
  return response.data.analysis;
}
