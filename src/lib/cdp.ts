/**
 * Mã nhúng CDP (PostHog tự host của Markee) cho website Unifarm — copy từ
 * Markee > Quản trị Không gian > Kết nối tài khoản > Markee Chat & Hành vi
 * khách hàng > Theo dõi website. `client_id` phải là "unifarm" để Markee gom
 * đúng dữ liệu về Không gian 104.Unifarm.
 *
 * So với mã gốc Markee cấp, chỉ thêm 3 điểm (không đổi key/host/client_id):
 *  - `capture_pageview: "history_change"`: Next.js App Router chuyển trang
 *    bằng History API, không tải lại trang, nên mặc định PostHog chỉ ghi
 *    $pageview ở lần tải đầu — thiếu mọi trang khách bấm sang sau đó.
 *  - `before_send`: không gửi gì từ /admin (trang quản trị nội bộ).
 *  - Không chạy trên localhost, để lúc dev không làm bẩn số liệu thật. Muốn
 *    thử trên máy: mở DevTools gõ localStorage.setItem("cdp_debug","1") rồi F5.
 */
export const CDP_API_HOST = "https://cdp.markeeai.com";
export const CDP_PROJECT_KEY = "phc_n9groDo44XMeYSHhBhUXGEx7aNBtZ5pJwAErJ8tYAhn3";
export const CDP_CLIENT_ID = "unifarm";

export const CDP_INIT_SCRIPT = `
(function () {
  var host = location.hostname;
  var debug = false;
  try { debug = !!localStorage.getItem("cdp_debug"); } catch (e) {}
  if ((host === "localhost" || host === "127.0.0.1") && !debug) return;

  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  posthog.init(${JSON.stringify(CDP_PROJECT_KEY)}, {
    api_host: ${JSON.stringify(CDP_API_HOST)},
    person_profiles: "identified_only",
    capture_pageview: "history_change",
    before_send: function (event) {
      return location.pathname.indexOf("/admin") === 0 ? null : event;
    }
  });
  posthog.register({ client_id: ${JSON.stringify(CDP_CLIENT_ID)} });
})();
`;
