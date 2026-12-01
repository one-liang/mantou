// Google 雲端硬碟連線設定
// Client ID 是公開資訊（每次登入的網址裡都看得到），可以放進公開 repo；
// 擋住別人亂用的是 Google Cloud 上設定的「已授權的 JavaScript 來源」，加上 Personal mode 只有本人能授權。
// client secret 網頁用不到，絕對不要放進來。

export const GOOGLE_CLIENT_ID: string = '1032125774233-c6i8olf93nk4ivdcdqt155mmrevklloa.apps.googleusercontent.com'

/** 唯讀整個雲端硬碟：只能看、不能改或刪。選資料夾後要讀得到裡面的檔案，所以不能用 drive.file */
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly'

export const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
