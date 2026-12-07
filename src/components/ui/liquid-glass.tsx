/**
 * =============================================================================
 *  شیشهٔ مایع (Liquid Glass)
 * =============================================================================
 *  الهام از «Liquid Glass» (Aceternity) و «Liquid Glass Button» در 21st.dev:
 *  یک فیلتر SVG با feDisplacementMap آنچه پشت پنل است را خم می‌کند، لبه‌ها
 *  کمی پراش رنگی (chromatic fringe) می‌گیرند و یک برق نوری روی لبهٔ بالا
 *  می‌نشیند.
 *
 *  ‎backdrop-filter: url(#…)‎ فقط در مرورگرهای Chromium کار می‌کند. اسکریپت
 *  کوچک `liquidGlassScript` پیش از اولین رنگ‌آمیزی روی <html> علامت
 *  data-lg="refract" می‌گذارد؛ بقیه مرورگرها همان شیشهٔ مات (blur + saturate)
 *  را می‌گیرند که در globals.css پایهٔ کلاس `.liquid-glass` است.
 *
 *  این کامپوننت فقط تعریف فیلترهاست و یک‌بار در ریشهٔ سایت رندر می‌شود.
 * =============================================================================
 */

/**
 * سیستم ضعیف (۴ هسته یا کمتر، یا ۴ گیگ رم یا کمتر): data-perf="low" روی <html>.
 * شیدرها و صحنهٔ سه‌بعدی با رزولوشن کمتر می‌کشند و شکست نور SVG شیشه‌ها (که
 * روی GPU ضعیف هر فریم گران است) خاموش می‌ماند؛ شیشهٔ مات همان می‌ماند.
 */
export const perfTierScript = `(function(){try{var n=navigator,c=n.hardwareConcurrency||8,m=n.deviceMemory||8;if(c<=4||m<=4){document.documentElement.setAttribute("data-perf","low")}}catch(e){}})();`;

export const liquidGlassScript = `(function(){try{if(document.documentElement.getAttribute("data-perf")==="low")return;var b=navigator.userAgentData&&navigator.userAgentData.brands;var c=b?b.some(function(x){return /Chromium/.test(x.brand)}):/Chrome\\//.test(navigator.userAgent)&&!/Edg\\/|OPR\\//.test(navigator.userAgent)||/Edg\\//.test(navigator.userAgent);if(c&&!matchMedia("(prefers-reduced-transparency: reduce)").matches){document.documentElement.setAttribute("data-lg","refract")}}catch(e){}})();`;

export function LiquidGlassFilters() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
      <defs>
        {/* پنل‌های بزرگ: موج نرم و پهن */}
        <filter id="lg-refract" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="7" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2.5" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="46" xChannelSelector="R" yChannelSelector="G" result="d1" />
          {/* پراش رنگی: کانال قرمز و آبی کمی متفاوت خم می‌شوند */}
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="58" xChannelSelector="R" yChannelSelector="G" result="d2" />
          <feColorMatrix in="d1" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
          <feColorMatrix in="d2" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feBlend in="r" in2="gb" mode="screen" />
        </filter>

        {/* کنترل‌های کوچک (دکمه، تراشه): موج ریزتر و کم‌دامنه‌تر */}
        <filter id="lg-refract-sm" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.02 0.03" numOctaves="1" seed="3" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="1.5" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="18" xChannelSelector="R" yChannelSelector="G" />
        </filter>

        {/*
          عدسی ذره‌بین محصول: شکست قوی‌تر روی لبه، با موجی که آرام جابه‌جا
          می‌شود تا شیشه زنده به نظر برسد. پراش رنگی مسی/طلایی، هم‌رنگ سایت.
        */}
        <filter id="lg-lens" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.018 0.024" numOctaves="2" seed="11" result="noise">
            <animate
              attributeName="baseFrequency"
              dur="7s"
              values="0.018 0.024;0.026 0.017;0.018 0.024"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feGaussianBlur in="noise" stdDeviation="1.2" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="34" xChannelSelector="R" yChannelSelector="G" result="d1" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="44" xChannelSelector="R" yChannelSelector="G" result="d2" />
          <feColorMatrix in="d1" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
          <feColorMatrix in="d2" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feBlend in="r" in2="gb" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
}
