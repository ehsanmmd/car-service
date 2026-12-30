"use client";
import { useState, useRef, useEffect } from "react";
import { X, CheckCircle2, CalendarDays, ChevronLeft } from "lucide-react";
import { dateParts, slotsFor, tehranClock } from "./schedule";
import { fa, services } from "./catalog";
import styles from "./booking.module.css";

const steps = ["خودرو", "مشخصات", "بازبینی"];
const fields = [
  {
    id: "vehicle",
    label: "برند و مدل خودرو",
    placeholder: "مثلاً پژو ۲۰۶",
    valid: (v) => /\p{L}/u.test(v) && v.length >= 2,
    error: "برند و مدل خودرو را وارد کنید.",
  },
  {
    id: "name",
    label: "نام و نام خانوادگی",
    placeholder: "مثلاً سارا احمدی",
    valid: (v) =>
      /^\p{L}[\p{L}\p{M}‌ .'-]*\s+\p{L}[\p{L}\p{M}‌ .'-]*$/u.test(v),
    error: "نام و نام خانوادگی را با فاصله وارد کنید.",
  },
  {
    id: "phone",
    label: "شماره موبایل",
    placeholder: "09xxxxxxxxx",
    valid: (v) => /^09[0-9]{9}$/.test(v),
    error: "شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.",
  },
];
function normalizePhone(value) {
  return value
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
    .replace(/[\s-]/g, "")
    .replace(/^\+98/, "0");
}
export default function Booking({
  center,
  address,
  service,
  price,
  day,
  chosen,
  seed,
}) {
  const dialog = useRef(null),
    heading = useRef(null);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ vehicle: "", name: "", phone: "" });
  const [errors, setErrors] = useState({});
  const [appointment, setAppointment] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [expired, setExpired] = useState(false);
  const unavailable = appointment && !receipt && (!chosen || expired);
  const active =
    step === 0 ? fields.slice(0, 1) : step === 1 ? fields.slice(1) : [];
  useEffect(() => {
    if (dialog.current.open) {
      dialog.current.scrollTop = 0;
      heading.current.focus();
    }
  }, [step, receipt, appointment]);
  function start() {
    const d = dateParts(day);
    const key = ["sf", center, service, day, chosen.minute].join(":");
    setAppointment({
      key,
      minute: chosen.minute,
      when:
        d.weekday +
        " " +
        d.day +
        " " +
        d.month +
        " " +
        d.year +
        "، ساعت " +
        chosen.label,
    });
    let code;
    try {
      code = sessionStorage.getItem(key);
    } catch {}
    setReceipt(code ? { code, saved: true } : null);
    setStep(0);
    setErrors({});
    setExpired(false);
    dialog.current.showModal();
  }
  function submit(e) {
    e.preventDefault();
    if (receipt || unavailable) return;
    const clean = {
      vehicle: values.vehicle.trim(),
      name: values.name.trim(),
      phone: normalizePhone(values.phone),
    };
    const invalid = active.filter((f) => !f.valid(clean[f.id]));
    if (invalid.length) {
      setErrors(Object.fromEntries(invalid.map((f) => [f.id, f.error])));
      e.currentTarget.elements.namedItem(invalid[0].id).focus();
      return;
    }
    setValues(clean);
    setErrors({});
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    const available = slotsFor(day, tehranClock(Date.now()), seed).some(
      (s) => s.minute === appointment.minute && !s.reason,
    );
    if (!available) {
      setExpired(true);
      return;
    }
    let code =
      "SF-" +
      crypto
        .getRandomValues(new Uint32Array(1))[0]
        .toString(16)
        .padStart(8, "0")
        .toUpperCase();
    let saved = false;
    try {
      code = sessionStorage.getItem(appointment.key) || code;
      sessionStorage.setItem(appointment.key, code);
      saved = true;
    } catch {}
    setReceipt({ code, saved });
    setValues({ vehicle: "", name: "", phone: "" });
  }
  return (
    <>
      <button
        className={"primary " + styles.start}
        disabled={!chosen}
        onClick={start}
      >
        ادامه رزرو <ChevronLeft />
      </button>
      <small>رزرو آزمایشی است و به مرکز ارسال نمی‌شود.</small>
      <dialog
        className={styles.box}
        ref={dialog}
        aria-labelledby="booking-title"
        onClose={() => {
          setAppointment(null);
          setReceipt(null);
        }}
      >
        <button
          type="button"
          aria-label="بستن"
          className="close"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        <h2 tabIndex={-1} ref={heading} id="booking-title">
          {receipt
            ? "رسید رزرو آزمایشی"
            : unavailable
              ? "زمان نوبت گذشته است"
              : ["اطلاعات خودرو", "اطلاعات تماس", "بازبینی رزرو"][step]}
        </h2>
        {unavailable ? (
          <>
            <p role="alert">لطفاً ساعت دیگری انتخاب کنید.</p>
            <button className="primary" onClick={() => dialog.current.close()}>
              بازگشت به تقویم
            </button>
          </>
        ) : (
          appointment && (
            <>
              {!receipt && (
                <ol className={styles.steps}>
                  {steps.map((label, i) => (
                    <li
                      key={label}
                      aria-current={step === i ? "step" : undefined}
                      className={step >= i ? styles.done : ""}
                    >
                      {fa(i + 1)}. {label}
                    </li>
                  ))}
                </ol>
              )}
              {receipt && (
                <div className={styles.success}>
                  <CheckCircle2 />
                  کد پیگیری <b dir="ltr">{receipt.code}</b>
                </div>
              )}
              <div className={styles.summary}>
                <strong>
                  {center} · {services[service]}
                </strong>
                <span>{address}</span>
                <span>
                  <CalendarDays />
                  {appointment.when}
                </span>
              </div>
              {receipt ? (
                <>
                  <p role="status">
                    {receipt.saved
                      ? "این رسید فقط در همین زبانه ذخیره شده است."
                      : "ذخیره رسید ممکن نشد. کد را یادداشت کنید."}{" "}
                    نوبت واقعی ثبت نشده است.
                  </p>
                  <button
                    className="primary"
                    onClick={() => dialog.current.close()}
                  >
                    پایان
                  </button>
                </>
              ) : (
                <form onSubmit={submit} noValidate>
                  {active.map((f) => (
                    <div className={styles.field} key={f.id}>
                      <label htmlFor={f.id}>{f.label}</label>
                      <input
                        id={f.id}
                        name={f.id}
                        required
                        type={f.id === "phone" ? "tel" : "text"}
                        dir={f.id === "phone" ? "ltr" : "auto"}
                        maxLength={f.id === "phone" ? 20 : 60}
                        placeholder={f.placeholder}
                        value={values[f.id]}
                        aria-invalid={!!errors[f.id]}
                        aria-describedby={
                          errors[f.id] ? f.id + "-error" : undefined
                        }
                        onChange={(e) => {
                          setValues({ ...values, [f.id]: e.target.value });
                          setErrors({ ...errors, [f.id]: null });
                        }}
                      />
                      {errors[f.id] && (
                        <small role="alert" id={f.id + "-error"}>
                          {errors[f.id]}
                        </small>
                      )}
                    </div>
                  ))}
                  {step === 2 && (
                    <dl>
                      {fields.map((f) => (
                        <div key={f.id}>
                          <dt>{f.label}</dt>
                          <dd dir="auto">{values[f.id]}</dd>
                        </div>
                      ))}
                      <div>
                        <dt>قیمت پایه</dt>
                        <dd>{fa(price * 1000)} تومان</dd>
                      </div>
                    </dl>
                  )}
                  <small>
                    {step === 2
                      ? "با تأیید، فقط یک رسید آزمایشی در این زبانه ایجاد می‌شود."
                      : "برای آزمایش از اطلاعات نمونه استفاده کنید."}
                  </small>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!step) dialog.current.close();
                        else {
                          setErrors({});
                          setStep(step - 1);
                        }
                      }}
                    >
                      {step ? "مرحله قبل" : "تغییر زمان"}
                    </button>
                    <button className="primary" type="submit">
                      {["ادامه", "بازبینی رزرو", "تأیید رزرو آزمایشی"][step]}
                    </button>
                  </div>
                </form>
              )}
            </>
          )
        )}
      </dialog>
    </>
  );
}
