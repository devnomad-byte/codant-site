const copyStatus = document.querySelector('#copy-status');

if (navigator.clipboard && copyStatus) {
  for (const block of document.querySelectorAll('.docs-code')) {
    const code = block.querySelector('code');
    const button = document.createElement('button');
    let resetTimer;

    button.type = 'button';
    button.textContent = '复制';
    button.setAttribute('aria-label', '复制此代码块');
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = '已复制';
        copyStatus.textContent = '已复制到剪贴板';
      } catch {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(code);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        button.textContent = '手动复制';
        copyStatus.textContent = '无法访问剪贴板，请手动复制代码';
      }

      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        button.textContent = '复制';
        copyStatus.textContent = '';
      }, 2200);
    });
    block.append(button);
  }
}
