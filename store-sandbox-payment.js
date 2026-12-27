"use strict";
(() => {
  const checkout = document.getElementById("checkoutFields");
  const submit = document.getElementById("submitOrder");
  if (!checkout || !submit) return;

  const panel = document.createElement("section");
  panel.id = "sandboxPaymentPanel";
  panel.className = "panel";
  panel.setAttribute("aria-labelledby", "sandboxPaymentTitle");
  panel.innerHTML = '<strong id="sandboxPaymentTitle">محاكاة الدفع — Sandbox</strong><p class="muted">وضع اختبار محلي فقط. لا يتصل ببنك أو بوابة دفع، ولا يخصم أموالًا أو يستخدم بيانات بطاقة حقيقية.</p><div class="field"><label for="sandboxPaymentOutcome">نتيجة المحاكاة</label><select id="sandboxPaymentOutcome"><option value="approved">نجاح تجريبي (Approved)</option><option value="declined">رفض تجريبي (Declined)</option><option value="cancelled">إلغاء تجريبي (Cancelled)</option></select></div><p id="sandboxPaymentStatus" class="status" role="status" aria-live="polite">اختر نتيجة الاختبار ثم اضغط تسجيل الطلب.</p>';
  checkout.insertBefore(panel, submit);

  const originalSubmit = submit.onclick;
  let running = false;
  submit.onclick = async function(event) {
    if (running) return;
    running = true;
    submit.disabled = true;
    const outcome = document.getElementById("sandboxPaymentOutcome").value;
    const status = document.getElementById("sandboxPaymentStatus");
    try {
      if (outcome === "declined") {
        status.textContent = "Sandbox: تم رفض العملية تجريبيًا. لم يتم إنشاء طلب ولم يحدث أي خصم.";
        status.classList.add("bad");
        return;
      }
      if (outcome === "cancelled") {
        status.textContent = "Sandbox: أُلغيت المحاكاة. لم يتم إنشاء طلب ولم يحدث أي خصم.";
        status.classList.remove("bad");
        return;
      }
      status.textContent = "Sandbox: محاكاة موافقة ناجحة؛ جارٍ تسجيل الطلب التجريبي…";
      status.classList.remove("bad");
      const before = document.getElementById("cartCount")?.textContent || "";
      if (typeof originalSubmit === "function") await originalSubmit.call(this, event);
      const after = document.getElementById("cartCount")?.textContent || "";
      if (before !== "0 منتجات" && after === "0 منتجات") {
        status.textContent = "Sandbox Approved: سُجّل الطلب للاختبار فقط. لا توجد معاملة مالية حقيقية.";
      } else {
        status.textContent = "انتهى اختبار المحاكاة، لكن لم يتأكد تسجيل الطلب. راجع رسالة المتجر.";
        status.classList.add("bad");
      }
    } catch (error) {
      status.textContent = "تعذر إكمال اختبار Sandbox: " + (error?.message || String(error));
      status.classList.add("bad");
    } finally {
      running = false;
      submit.disabled = false;
    }
  };
})();
