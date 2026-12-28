// Newsletter signup: every form[data-newsletter] posts to the HubSpot form in
// data/site.ts. On success the form gives way to the thank-you line; on
// failure it stays, with the reason under it.
import { newsletter } from "../data/site";

const ENDPOINT = `https://api.hsforms.com/submissions/v3/integration/submit/${newsletter.portalId}/${newsletter.formId}`;
const FAILED = "Something went wrong. Please try again.";

async function subscribe(email: string): Promise<string> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      submittedAt: Date.now(),
      fields: [{ objectTypeId: "0-1", name: "email", value: email }],
      context: { pageUri: location.href, pageName: document.title },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.errors?.[0]?.errorType === "INVALID_EMAIL" ? "Please enter a valid email address." : FAILED);
  // HubSpot's message can carry markup; only its text is shown.
  const text = new DOMParser().parseFromString(data.inlineMessage ?? "", "text/html").body.textContent?.trim();
  return text || "Thanks for subscribing!";
}

for (const form of document.querySelectorAll<HTMLFormElement>("form[data-newsletter]")) {
  const input = form.querySelector<HTMLInputElement>("input[type=email]")!;
  const button = form.querySelector<HTMLButtonElement>("button")!;
  const status = form.parentElement!.querySelector<HTMLElement>("[data-newsletter-status]")!;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    // aria-disabled, not disabled: disabling the focused button drops focus.
    if (button.getAttribute("aria-disabled") === "true") return;
    button.setAttribute("aria-disabled", "true");
    status.textContent = "Subscribing…";
    delete status.dataset.state;
    try {
      const message = await subscribe(input.value.trim());
      const hadFocus = form.contains(document.activeElement);
      form.hidden = true;
      status.textContent = message;
      if (hadFocus) status.focus();
    } catch (err) {
      const timedOut = err instanceof DOMException && err.name === "TimeoutError";
      const offline = err instanceof TypeError;
      status.textContent = timedOut || offline ? "Couldn’t reach the server. Please try again." : (err as Error).message;
      status.dataset.state = "error";
    } finally {
      button.removeAttribute("aria-disabled");
    }
  });

  input.addEventListener("input", () => {
    if (status.dataset.state !== "error") return;
    status.textContent = "";
    delete status.dataset.state;
  });
}
