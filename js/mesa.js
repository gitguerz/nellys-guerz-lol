// La mesa: tap a pin on the table photo, and the card shows that dish.
// Each pin is a <button> carrying its dish in data-* attributes, so the words live in the HTML, not here.

const pins = document.querySelectorAll('.mesa .pin');              // every dish pin on the photo
const fields = ['es', 'en', 'price', 'tip'];                       // the four lines of the card

function show(pin) {                                               // put one pin's dish on the card
  pins.forEach(p => p.setAttribute('aria-pressed', String(p === pin))); // only this pin reads as pressed
  fields.forEach(key => {                                          // for each line of the card...
    document.getElementById('mesa-' + key).textContent = pin.dataset[key]; // ...copy the matching data-* value
  });
}

pins.forEach(pin => pin.addEventListener('click', () => show(pin))); // tap or click a pin to show it
