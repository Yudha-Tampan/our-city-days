(function () {
  var root = document.documentElement;
  var vv = window.visualViewport;
  var base = 0;
  var open = false;
  var pending = 0;

  function visibleHeight() {
    return Math.round(vv ? vv.height : window.innerHeight);
  }

  function sync() {
    var h = visibleHeight();
    var t = Math.round(vv ? vv.offsetTop : 0);
    var wasOpen = open;
    open = base > 0 && h < base * 0.82;
    if (!open && h >= base * 0.9) base = h;
    root.style.setProperty('--vvh', h + 'px');
    root.style.setProperty('--vvt', t + 'px');
    root.classList.toggle('kb-open', open);
    root.classList.toggle('kb-tight', open && h < 120);
    if (open && !wasOpen) {
      requestAnimationFrame(function () {
        var box = document.getElementById('chat-msgs');
        if (box) box.scrollTop = box.scrollHeight;
      });
    }
  }

  function schedule() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(sync);
  }

  if (vv) {
    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
  }
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', function () {
    base = 0;
    setTimeout(schedule, 350);
  });
  document.addEventListener('focusin', function () { setTimeout(schedule, 60); });
  document.addEventListener('focusout', function () { setTimeout(schedule, 260); });
  window.addEventListener('load', function () { base = 0; schedule(); });
  schedule();
})();
