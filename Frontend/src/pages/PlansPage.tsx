import { useEffect, useState } from "react";
import { Check, Crown, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { request } from "../lib/api";
import type { Subscription, SubscriptionPlan } from "../lib/types";

const planBenefits: Record<string, string[]> = {
  free: ["Explore the full catalog", "One personal profile", "Save your favorites"],
  standard: ["Everything in Free", "Stream in 1080p", "Up to 3 profiles"],
  premium: ["Everything in Standard", "Stream in 4K", "Up to 5 profiles"],
};

export default function PlansPage() {
  const [plans, setPlans] = useState<Record<string, SubscriptionPlan> | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [busyPlan, setBusyPlan] = useState("");
  const [error, setError] = useState("");
  const loading = plans === null && !error;

  useEffect(() => {
    let active = true;
    async function fetchPlans() {
      try {
        const [planResponse, subscriptionResponse] = await Promise.all([
          request<Record<string, SubscriptionPlan>>("/subscriptions/plans"),
          request<Subscription>("/subscriptions"),
        ]);
        if (active) {
          setPlans(planResponse.data);
          setSubscription(subscriptionResponse.data);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load plans.");
      }
    }
    void fetchPlans();
    return () => {
      active = false;
    };
  }, []);

  async function choosePlan(plan: string) {
    setBusyPlan(plan);
    setError("");
    try {
      const response = await request<Subscription>("/subscriptions/upgrade", {
        method: "POST",
        body: JSON.stringify({ plan }),
      });
      setSubscription(response.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your plan.");
    } finally {
      setBusyPlan("");
    }
  }

  async function cancelPlan() {
    setBusyPlan("cancel");
    setError("");
    try {
      const response = await request<Subscription>("/subscriptions/cancel", { method: "POST" });
      setSubscription(response.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not cancel your plan.");
    } finally {
      setBusyPlan("");
    }
  }

  if (loading) return <div className="loading-panel page-container"><span className="spinner" /> Loading membership…</div>;

  return (
    <section className="plans-page page-container">
      <div className="page-intro page-intro--center">
        <span className="eyebrow"><Crown size={14} /> YOUR NEXT CHAPTER</span>
        <h1>More stories.<br /><span>One simple plan.</span></h1>
        <p>Find the membership that fits the way you watch.</p>
      </div>
      {error ? <div className="page-error" role="alert">{error}</div> : null}
      {subscription ? (
        <div className="current-plan">
          <div className="current-plan__icon"><Sparkles size={18} /></div>
          <div>
            <strong>Your plan: {subscription.planName}</strong>
            <span>
              {subscription.status === "active"
                ? subscription.canStream ? `${subscription.videoQuality} streaming is ready.` : "Your free membership is active."
                : `Membership status: ${subscription.status}.`}
            </span>
          </div>
          {subscription.status === "active" && subscription.plan !== "free" ? (
            <button className="quiet-button" disabled={busyPlan === "cancel"} onClick={() => void cancelPlan()} type="button">
              {busyPlan === "cancel" ? "Updating…" : "Cancel plan"}
            </button>
          ) : null}
        </div>
      ) : null}
      <div className="plan-grid">
        {Object.entries(plans || {}).map(([key, plan]) => {
          const isCurrent = subscription?.plan === key && subscription.status === "active";
          return (
            <article className={`plan-card${key === "premium" ? " plan-card--featured" : ""}`} key={key}>
              {key === "premium" ? <span className="plan-card__ribbon">MOST LOVED</span> : null}
              <span className="eyebrow">{plan.videoQuality === "none" ? "START HERE" : `${plan.videoQuality} EXPERIENCE`}</span>
              <h2>{plan.name}</h2>
              <p className="plan-price">
                <strong>${plan.priceMonthly.toFixed(2)}</strong><span>/ month</span>
              </p>
              <span className="plan-quality">{plan.canStream ? `Stream in ${plan.videoQuality}` : "Browse & build your list"}</span>
              <ul>
                {(planBenefits[key] || []).map((benefit) => (
                  <li key={benefit}><Check size={16} />{benefit}</li>
                ))}
              </ul>
              <button
                className={key === "premium" ? "button button--primary button--full" : "button button--outline button--full"}
                disabled={Boolean(busyPlan) || isCurrent}
                onClick={() => void choosePlan(key)}
                type="button"
              >
                {busyPlan === key ? "Updating…" : isCurrent ? "Current plan" : `Choose ${plan.name}`}
              </button>
            </article>
          );
        })}
      </div>
      <p className="plan-note">Plan changes are simulated for this demo. No payment details are collected.</p>
      <Link className="quiet-link plans-back" to="/browse">Back to your collection</Link>
    </section>
  );
}
