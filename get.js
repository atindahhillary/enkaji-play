// /get: the QR code lands here. Android goes straight to the APK; iPhone sees the Add to Home Screen steps.
(function () {
  var ua = navigator.userAgent;
  var ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1); // iPadOS says Mac
  var android = /android/i.test(ua);
  if (android) {
    document.getElementById('ios').hidden = true;
    document.getElementById('msg').textContent = 'Your download is starting.';
    location.href = 'enkaji-play.apk';
  } else if (ios) {
    document.getElementById('android').hidden = true;
    document.getElementById('msg').textContent = 'Three taps to put it on your iPhone.';
  }
})();
