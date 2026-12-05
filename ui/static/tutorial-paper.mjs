/** Opening and closing sheets share one focus and navigation lifecycle. */
export function paperDialog(title, content, actions) {
  const dialog = document.createElement('dialog');
  dialog.className = 'tutorial-paper';
  dialog.setAttribute('aria-labelledby', 'tutorial-paper-title');
  dialog.innerHTML = `<h2 id="tutorial-paper-title">${title}</h2>${content}
    <p class="tutorial-error" role="alert" hidden></p><div class="actions">${actions}</div>`;
  const app = document.querySelector('#app');
  const prior = document.activeElement;
  app.inert = true;
  document.body.append(dialog);
  dialog.showModal();
  let closing = false;
  let busy = false;

  function remove(restoreFocus = true) {
    dialog.close();
    dialog.remove();
    app.inert = false;
    if (restoreFocus && prior?.isConnected) prior.focus({preventScroll:true});
  }

  async function dismiss(next) {
    if (busy || closing || !dialog.isConnected) return;
    closing = true;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.classList.add('is-exiting');
      await dialog.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(6px)'}],
        {duration:115,easing:'ease-out',fill:'forwards'}).finished.catch(()=>{});
    }
    if (!dialog.isConnected) return;
    remove(!next);
    next?.();
  }

  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    void dismiss();
  });
  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-paper-close]')) void dismiss();
  });
  return {
    dialog, dismiss, remove,
    setBusy(value) {
      busy = value;
      for (const button of dialog.querySelectorAll('button')) button.disabled = value;
    },
    showError(message) {
      const error = dialog.querySelector('.tutorial-error');
      error.textContent = message;
      error.hidden = false;
    },
  };
}
