/**
 * WhatsApp messages for the Student Entrepreneur flow.
 *
 * Every step of the work (taken, paid, delivered, finished, cancelled) builds
 * a ready-to-send WhatsApp message. The person taps the button and the message
 * opens in WhatsApp already written, to the owner, the freelancer or Thozhaa.
 * Money is coordinated the same way: payment proof goes to Thozhaa on WhatsApp
 * and the release is confirmed there.
 *
 * This uses click-to-chat links (wa.me), which need no backend. If you later
 * connect the WhatsApp Business Cloud API, replace `buildNotice` with a server
 * call that sends the same text - the screens won't change.
 */
import { toWhatsAppUrl } from "./booking";
import { SUPPORT_WA_NUMBER, formatINR, payoutFor, categoryLabel } from "./freelanceStore";

const when = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "-";

const summary = (w) =>
  `*${w.title}*\n` +
  `Work ID: ${w.id}\n` +
  `Category: ${categoryLabel(w.category)}\n` +
  `Amount: ${formatINR(w.budget)}\n` +
  `Deadline: ${when(w.deadline)}`;

const link = (phone, text) => toWhatsAppUrl(phone, text);

/**
 * One notice = a title for the popup, a one-line explanation and the
 * WhatsApp buttons (who to message). Returned for each event type.
 */
export const buildNotice = (event, work) => {
  const owner = work.owner;
  const fl = work.freelancer;
  const { payout } = payoutFor(work.budget);

  switch (event) {
    case "posted":
      return {
        title: "Your work is live",
        text: "Freelancers can see it now. You'll get a WhatsApp message when someone takes it.",
        actions: [
          {
            label: "Tell Thozhaa support",
            sub: "Optional - share your new work",
            href: link(
              SUPPORT_WA_NUMBER,
              `Hello Thozhaa, I just posted a work on Student Entrepreneur.\n\n${summary(work)}\nPosted by: ${owner.name}`
            ),
          },
        ],
      };

    case "taken":
      return {
        title: "You took this work",
        text: "Send the details to the owner on WhatsApp so they know who is working on it.",
        actions: [
          {
            label: `Message ${owner.name} (owner)`,
            sub: "Confirm you've started",
            primary: true,
            href: link(
              owner.phone,
              `Hello ${owner.name}, this is ${fl.name}.\nI have taken your work on Thozhaa - Student Entrepreneur.\n\n${summary(work)}\n\nPlease share the files / details I need. I'll update you here as I go.`
            ),
          },
          {
            label: "Inform Thozhaa support",
            sub: "So the work is tracked",
            href: link(
              SUPPORT_WA_NUMBER,
              `Thozhaa update - WORK TAKEN\n\n${summary(work)}\nOwner: ${owner.name} (${owner.phone})\nFreelancer: ${fl.name} (${fl.phone})\nStatus: In progress`
            ),
          },
        ],
      };

    case "paid":
      return {
        title: "Payment marked",
        text: `Send the ${formatINR(work.budget)} payment screenshot to Thozhaa on WhatsApp. The amount is held safely until you approve the work.`,
        actions: [
          {
            label: "Send payment proof to Thozhaa",
            sub: `${formatINR(work.budget)} · attach your UPI screenshot`,
            primary: true,
            href: link(
              SUPPORT_WA_NUMBER,
              `Thozhaa update - PAYMENT SENT\n\n${summary(work)}\nPaid by: ${owner.name} (${owner.phone})\nFreelancer: ${fl?.name || "-"}\n\nI have paid ${formatINR(work.budget)}. Screenshot attached. Please hold it until the work is approved.`
            ),
          },
          {
            label: `Tell ${fl?.name || "freelancer"} payment is done`,
            sub: "So they can work with confidence",
            href: link(
              fl?.phone,
              `Hello ${fl?.name}, I have paid ${formatINR(work.budget)} to Thozhaa for "${work.title}". The amount is held safely and will be released when I approve the work.`
            ),
          },
        ],
      };

    case "delivered":
      return {
        title: "Marked as delivered",
        text: "Send the final files to the owner on WhatsApp so they can review and approve.",
        actions: [
          {
            label: `Send work to ${owner.name}`,
            sub: "Attach the final files",
            primary: true,
            href: link(
              owner.phone,
              `Hello ${owner.name}, I have completed "${work.title}" (Work ID: ${work.id}).\nFinal files attached. Please review and approve on Thozhaa so the payment can be released.`
            ),
          },
          {
            label: "Inform Thozhaa support",
            sub: "Status: Delivered",
            href: link(
              SUPPORT_WA_NUMBER,
              `Thozhaa update - WORK DELIVERED\n\n${summary(work)}\nFreelancer: ${fl.name}\nOwner: ${owner.name}\nStatus: Delivered, waiting for owner approval`
            ),
          },
        ],
      };

    case "finished":
      return {
        title: "Work finished",
        text: `Great! Ask Thozhaa to release ${formatINR(payout)} to the freelancer on WhatsApp.`,
        actions: [
          {
            label: "Ask Thozhaa to release payment",
            sub: `${formatINR(payout)} to ${fl?.name || "freelancer"}`,
            primary: true,
            href: link(
              SUPPORT_WA_NUMBER,
              `Thozhaa update - WORK APPROVED\n\n${summary(work)}\nOwner: ${owner.name}\nFreelancer: ${fl?.name} (${fl?.phone})\n\nI approve this work. Please release ${formatINR(payout)} to the freelancer.`
            ),
          },
          {
            label: `Thank ${fl?.name || "freelancer"}`,
            sub: "Share your feedback",
            href: link(
              fl?.phone,
              `Hello ${fl?.name}, I approved "${work.title}". Thank you for the great work! Your payment is being released by Thozhaa.`
            ),
          },
        ],
      };

    case "withdrawn":
      return {
        title: "You left this work",
        text: "The work is open again. Let the owner know on WhatsApp.",
        actions: [
          {
            label: `Message ${owner.name}`,
            sub: "Explain you've stepped away",
            primary: true,
            href: link(
              owner.phone,
              `Hello ${owner.name}, I'm sorry - I need to withdraw from "${work.title}" (Work ID: ${work.id}). It's open again for other freelancers.`
            ),
          },
        ],
      };

    case "cancelled": {
      const refund = work.payment === "refund";
      const actions = [];
      if (fl) {
        actions.push({
          label: `Tell ${fl.name} (freelancer)`,
          sub: "Let them know it's cancelled",
          primary: !refund,
          href: link(
            fl.phone,
            `Hello ${fl.name}, I have cancelled "${work.title}" (Work ID: ${work.id}).${work.cancelReason ? `\nReason: ${work.cancelReason}` : ""}\nThank you for your time.`
          ),
        });
      }
      if (refund) {
        actions.unshift({
          label: "Request refund from Thozhaa",
          sub: `${formatINR(work.budget)} paid earlier`,
          primary: true,
          href: link(
            SUPPORT_WA_NUMBER,
            `Thozhaa update - WORK CANCELLED\n\n${summary(work)}\nOwner: ${owner.name} (${owner.phone})${work.cancelReason ? `\nReason: ${work.cancelReason}` : ""}\n\nI have cancelled this work. Please refund ${formatINR(work.budget)}.`
          ),
        });
      }
      return {
        title: "Work cancelled",
        text: refund
          ? "Ask Thozhaa for your refund on WhatsApp."
          : fl
          ? "Let the freelancer know on WhatsApp."
          : "This work has been closed.",
        actions,
      };
    }

    default:
      return null;
  }
};

/** A plain "chat with the other person" link for the detail page. */
export const chatLink = (toPerson, work, fromName) =>
  link(
    toPerson?.phone,
    `Hello ${toPerson?.name}, this is ${fromName} about "${work.title}" (Work ID: ${work.id}) on Thozhaa.`
  );
