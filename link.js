// Bluetooth LE to the ESP32 body and the micro:bit pocket pet.
// Both speak lines of text over a "UART" service. They disagree on which of
// the two characteristics is for writing, so it is chosen by its properties.
(function () {
  const SVC = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
  const A = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';
  const B = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
  const NAMES = { body: ['PetBody'], pocket: ['BBC micro:bit', 'uBit'] };

  function makeLink(kind, onLine, onState) {
    let device = null, write = null, timer = 0, wanted = false, queue = Promise.resolve(), buf = '', current = null, stopHearing = null;
    const L = { state: 'off', last: '', lastAt: 0 };
    const set = v => { L.state = v; onState(kind, v); };

    async function open() {
      const gatt = await device.gatt.connect();
      const svc = await gatt.getPrimaryService(SVC);
      const pair = [await svc.getCharacteristic(A), await svc.getCharacteristic(B)];
      const listen = pair.find(c => c.properties.notify || c.properties.indicate);
      write = pair.find(c => c !== listen);
      buf = '';
      current = listen;
      const dec = new TextDecoder();
      // iPhone Bluetooth browsers differ in which style of listener they
      // support, so use both and ignore an event already seen.
      let seen = null;
      const hear = e => {
        if (e === seen || listen !== current) return;
        seen = e;
        const value = e?.target?.value || listen.value;
        if (!value) return;
        buf += dec.decode(value);
        const lines = buf.split(/\r?\n/);
        buf = lines.pop().slice(-64);
        for (const l of lines) if (l.trim()) { L.last = l.trim(); L.lastAt = Date.now(); onLine(kind, l.trim()); }
      };
      if (stopHearing) stopHearing();
      listen.oncharacteristicvaluechanged = hear;
      listen.addEventListener?.('characteristicvaluechanged', hear);
      stopHearing = () => listen.removeEventListener?.('characteristicvaluechanged', hear);
      L.last = ''; L.lastAt = 0;
      await listen.startNotifications();
      set('on');
    }

    // Out of range is normal for the pocket pet, so keep trying quietly.
    function retry(wait = 3000) {
      clearTimeout(timer);
      if (!wanted) return;
      set('away');
      timer = setTimeout(async () => {
        try { await open(); } catch { retry(Math.min(20000, wait * 1.5)); }
      }, wait);
    }

    L.connect = async () => {
      if (!navigator.bluetooth) throw new Error('no-bluetooth');
      device = await navigator.bluetooth.requestDevice({
        filters: NAMES[kind].map(namePrefix => ({ namePrefix })), optionalServices: [SVC],
      });
      device.addEventListener('gattserverdisconnected', () => { write = null; retry(); });
      wanted = true;
      set('joining');
      try { await open(); } catch (e) { wanted = false; set('off'); throw e; }
    };
    L.stop = () => { wanted = false; clearTimeout(timer); write = null; device?.gatt?.disconnect(); set('off'); };
    // One write at a time: overlapping GATT writes are refused.
    L.send = text => {
      if (!write) return;
      const data = new TextEncoder().encode(text + '\n');
      queue = queue.then(() => write && (write.properties.writeWithoutResponse && write.writeValueWithoutResponse
        ? write.writeValueWithoutResponse(data) : write.writeValue(data))).catch(() => {});
    };
    return L;
  }
  window.makeLink = makeLink;
})();
