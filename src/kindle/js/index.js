import { showDimmer, hideDimmer } from '../../base/js/utils.js'
import { BaseStore } from '../../base/js/base.js'
import { checkTokenFn, sendEmailFn } from './email.js'

const STORAGEKEY = 'kindleTokenInfo'

let targetKindleEmail = ''

/**
 * tokenInfo = {
 *   accessToken: 'xxxx@kindle.com'
 * }
 **/

const initSetting = (callback) => {
  const containerEl = document.querySelector('.edit-container');
  containerEl.style.display = ''

  const sourceEmailInput = containerEl.querySelector('input[name="sourceEmail"]');
  const copyBtn = containerEl.querySelector('.copy-source-email-btn');

  if (sourceEmailInput && copyBtn) {
    sourceEmailInput.addEventListener('focus', function () {
      this.select();
    });

    copyBtn.addEventListener('click', async function (e) {
      e.preventDefault();
      const textToCopy = sourceEmailInput.value;
      try {
        await navigator.clipboard.writeText(textToCopy);
        const originalText = copyBtn.textContent;
        copyBtn.textContent = 'copied';
        copyBtn.classList.add('positive');
        setTimeout(() => {
          copyBtn.textContent = originalText;
          copyBtn.classList.remove('positive');
        }, 1500);
      } catch (err) {
        sourceEmailInput.select();
        document.execCommand('copy');
        const originalText = copyBtn.textContent;
        copyBtn.textContent = 'copied';
        copyBtn.classList.add('positive');
        setTimeout(() => {
          copyBtn.textContent = originalText;
          copyBtn.classList.remove('positive');
        }, 1500);
      }
    });
  }

  const targetEmailInput = containerEl.querySelector('input[name="targetEmail"]');

  const tokenInfoStr = localStorage.getItem(STORAGEKEY) || ''
  try {

    const _tokenInfo = JSON.parse(tokenInfoStr)
    if (_tokenInfo.accessToken) {
      targetEmailInput.value = _tokenInfo.accessToken;
    }
  } catch(e){}

  const targetEmailField = targetEmailInput.parentElement;
  const formEl = containerEl.querySelector('.ui.form');

  const isValidEmail = (email) => {
    if(!email) return false;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const validateTargetEmail = (checkBlank=false) => {
    if (!targetEmailInput || !formEl) return false;
    const value = targetEmailInput.value.trim();
    if (value === '' && !checkBlank) {
      formEl.classList.remove('error');
      targetEmailField.classList.remove('error')
      return false;
    }
    const isValid = isValidEmail(value);
    if (isValid) {
      formEl.classList.remove('error');
      targetEmailField.classList.remove('error')
    } else {
      formEl.classList.add('error');
      targetEmailField.classList.add('error')
    }
    return isValid;
  };

  if (targetEmailInput && formEl) {
    targetEmailInput.addEventListener('input', ()=> validateTargetEmail());
    targetEmailInput.addEventListener('blur', ()=> validateTargetEmail());
    if (targetEmailInput.value.trim() !== '') {
      validateTargetEmail();
    }
  }

  const saveBtn = containerEl.querySelector('.save-btn')
  saveBtn.onclick = ()=>{
    if (validateTargetEmail(true)){
      const targetEmail = targetEmailInput.value.trim();
      console.log('email:::', targetEmail)
      containerEl.style.display = 'none'
      callback(null, targetEmail)
    }
  }

  const cancelBtn = containerEl.querySelector('.cancel-btn')
  cancelBtn.onclick = ()=>{
    callback();
  }
};

const checkAuthFn = async (initInfo={})=>{
  initInfo = initInfo || {}
  const tokenInfoStr = localStorage.getItem(STORAGEKEY) || ''
  try{
    const tokenInfo = initInfo.authInfo || JSON.parse(tokenInfoStr)
    if (!tokenInfo || !tokenInfo.accessToken) return false
    targetKindleEmail = tokenInfo.accessToken;
  } catch(err){
    console.log('err', err)
    return false
  }
  return true
}

const authFn = async ()=>{
  hideDimmer();
  return new Promise((resolve, reject)=>{
    initSetting((err, targetEmail)=>{
      showDimmer();
      if (targetEmail) {
        const tokenInfo = {
          accessToken: targetEmail
        }
        localStorage.setItem(STORAGEKEY, JSON.stringify(tokenInfo))
        targetKindleEmail = targetEmail
        resolve(tokenInfo)
      } else {
        // 关闭窗口？
        resolve()
      }
    });
    //localStorage.setItem(STORAGEKEY, JSON.stringify(tokenInfo))
    //targetKindleEmail = tokenInfo.accessToken;
  })
}

const uploadFileFn = async (file, opts) => {
  //const UPLOAD_FILE_SIZE_LIMIT = 150 * 1024 * 1024;
  const UPLOAD_FILE_SIZE_LIMIT = 50 * 1024 * 1024;
  return new Promise((resolve, reject)=>{
    if (!opts.authInfo) {
      resolve();
    }
    if (file.size < UPLOAD_FILE_SIZE_LIMIT) {
      // File is smaller than 150 MB - use filesUpload API
      // 发送邮件的逻辑， 可以考虑嵌入 iframe 来发送邮件
      //TODO
      console.log('send to kindle', file)
      grecaptcha.ready(async function() {
        try {
          const token = await grecaptcha.execute('6LcAVmgnAAAAANvkhYwg82txgCGB5x9OVum2Q4p7', {action: 'submit'});
          const checkTokenResult = await checkTokenFn(token);
          if (checkTokenResult.success) {
            const resJson = await sendEmailFn(targetKindleEmail, file, token);
            if (resJson.success) {
              resolve({})
            } else {
              reject('error:' + resJson.msg)
            }
          } else {
            reject(checkTokenResult.msg || 'reCaptcha error')
          }
        } catch (e){
          reject('error:' + e)
        }
      })
    } else {
      reject('filesize too large')
    }
  })
};


class KindleStore extends BaseStore {
  async checkAuth(initInfo) {
    return await checkAuthFn(initInfo)
  }
  async auth(){
    return await authFn()
  }
  async uploadFile(file, opts){
    const result = await uploadFileFn(file, opts)
    if (!result) return
    return {
      pdfInfo: file._pdfInfo,
      msg: `Send to your kindle success.`
    }
  }
}

const init = async () => {
  const kindleStore = new KindleStore();
  kindleStore.start()
};

init()
