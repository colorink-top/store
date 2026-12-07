
const serverURL = `https://colorink.top/email-server`
//const serverURL = `http://localhost:4012`
const mailInfo = {
  vip: false,
  token: '',
  title: '',
  files: [],
}


const uploadResourceFn = async (fileInfo, ctoken) => {
  return new Promise((resolve, reject)=>{
    const url = serverURL + "/uploadresource";
    const formData = new FormData()
    formData.append('resourcefile', fileInfo.data)
    formData.append('captchaToken', ctoken)
    formData.append('token', mailInfo.token)
    const xmlHTTP = new XMLHttpRequest();
    //xmlHTTP.upload.addEventListener("progress", progressFunction, false);
    xmlHTTP.addEventListener("load", (res, a, b,c)=> {
      try {
        const resTarget = res.target;
        const responseText = resTarget.responseText;
        const resJson = JSON.parse(responseText)
        if (resJson.success) {
          resolve(resJson.uid)
        } else {
          reject(resJson.msg)
        }
      } catch (e){
        reject(e);
      }
    }, false);
    xmlHTTP.addEventListener("error", (e)=>{
      console.log('eeeee', e)
      reject()
    }, false);
    xmlHTTP.addEventListener("abort", ()=>{
      reject()
    }, false);
    xmlHTTP.open("POST", url, true);
    //xmlHTTP.setRequestHeader('book_id','10');
    xmlHTTP.send(formData);
  })
}

const uploadResourcesFn = async (file, ctoken)=>{
  const attachments = []
  const fileInfo = file._pdfInfo
  const uid = await uploadResourceFn(fileInfo, ctoken)
  attachments.push({
    filename: fileInfo.meta.filename,
    uid,
  })
  return attachments
}

export const checkTokenFn = async (ctoken)=> {
  const tokenData = {
    token: mailInfo.token,
    captchaToken: ctoken
  }
  const rawResponse = await fetch(serverURL + '/checktoken', {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(tokenData)
  });
  const resJson = await rawResponse.json();
  return resJson;
}

export const sendEmailFn = async (mailTo, file, ctoken)=> {
  const pdfInfo = file._pdfInfo
  const html = ''
  const attachments = await uploadResourcesFn(file, ctoken);
  const emailData = {
    //to: 'suziwen1@gmail.com',
    to: mailTo,
    //subject: pdfInfo.meta.title,
    subject: '', // https://www.amazon.com/sendtokindle/email
    html,
    captchaToken: ctoken,
    token: mailInfo.token,
    isKindle: true,
    attachments
  }
  console.log('mail infos:::', emailData)
  const rawResponse = await fetch(serverURL + '/publicemailfile', {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(emailData)
  });
  const resJson = await rawResponse.json();
  return resJson
}


