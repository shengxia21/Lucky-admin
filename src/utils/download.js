import axios from 'axios'
import { ElLoading, ElMessage } from 'element-plus'
import { saveAs } from 'file-saver'
import { getToken } from '@/utils/auth'
import errorCode from '@/utils/errorCode'
import { tansParams, blobValidate } from '@/utils/lucky'
import service from './request'

const baseURL = import.meta.env.VITE_APP_BASE_API
let downloadLoadingInstance

/** 解析 blob 中的 JSON 错误信息并提示 */
async function printErrMsg(data) {
  const resText = await data.text()
  const rspObj = JSON.parse(resText)
  const errMsg = errorCode[rspObj.code] || rspObj.msg || errorCode['default']
  ElMessage.error(errMsg)
}

/**
 * 按接口地址下载文件（POST + blob + loading + 错误码翻译）
 *
 * @param {String} url 接口地址
 * @param {Object} params 请求参数
 * @param {String} filename 保存文件名
 * @param {Object} config 额外 axios 配置
 */
export async function file(url, params, filename, config) {
  downloadLoadingInstance = ElLoading.service({
    text: '正在下载数据，请稍候',
    background: 'rgba(0, 0, 0, 0.7)',
  })
  return service
    .post(url, params, {
      transformRequest: [
        params => {
          return tansParams(params)
        },
      ],
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      responseType: 'blob',
      ...config,
    })
    .then(async data => {
      const isBlob = blobValidate(data)
      if (isBlob) {
        const blob = new Blob([data])
        saveAs(blob, filename)
      } else {
        await printErrMsg(data)
      }
      downloadLoadingInstance.close()
    })
    .catch(r => {
      console.error(r)
      ElMessage.error('下载文件出现错误，请联系管理员！')
      downloadLoadingInstance.close()
    })
}

/**
 * 下载 zip 压缩包
 *
 * @param {String} url 相对接口地址（自动拼接 baseURL）
 * @param {String} name 保存文件名
 */
export function zip(url, name) {
  url = baseURL + url
  downloadLoadingInstance = ElLoading.service({
    text: '正在下载数据，请稍候',
    background: 'rgba(0, 0, 0, 0.7)',
  })
  axios({
    method: 'get',
    url: url,
    responseType: 'blob',
    headers: { Authorization: 'Bearer ' + getToken() },
  })
    .then(res => {
      const isBlob = blobValidate(res.data)
      if (isBlob) {
        const blob = new Blob([res.data], { type: 'application/zip' })
        saveAs(blob, name)
      } else {
        printErrMsg(res.data)
      }
      downloadLoadingInstance.close()
    })
    .catch(r => {
      console.error(r)
      ElMessage.error('下载文件出现错误，请联系管理员！')
      downloadLoadingInstance.close()
    })
}

/**
 * 下载资源文件
 *
 * @param {String} resource 资源路径
 */
export function resource(resource) {
  const url = baseURL + '/common/download/resource?resource=' + encodeURIComponent(resource)
  axios({
    method: 'get',
    url: url,
    responseType: 'blob',
    headers: { Authorization: 'Bearer ' + getToken() },
  }).then(res => {
    const isBlob = blobValidate(res.data)
    if (isBlob) {
      const blob = new Blob([res.data])
      saveAs(blob, decodeURIComponent(res.headers['download-filename']))
    } else {
      printErrMsg(res.data)
    }
  })
}

/**
 * 按文件名下载 /common/download 接口文件
 *
 * @param {String} name 服务端文件名
 * @param {Boolean} isDelete 下载后是否删除服务端原文件
 */
export function name(name, isDelete = true) {
  const url =
    baseURL + '/common/download?fileName=' + encodeURIComponent(name) + '&delete=' + isDelete
  axios({
    method: 'get',
    url: url,
    responseType: 'blob',
    headers: { Authorization: 'Bearer ' + getToken() },
  }).then(res => {
    const isBlob = blobValidate(res.data)
    if (isBlob) {
      const blob = new Blob([res.data])
      saveAs(blob, decodeURIComponent(res.headers['download-filename']))
    } else {
      printErrMsg(res.data)
    }
  })
}

/**
 * 将文本内容保存为文件
 *
 * @param {String} text 文本内容
 * @param {String} name 保存文件名
 * @param {Object} opts file-saver 配置
 */
export function saveTextAs(text, name, opts) {
  saveAs(text, name, opts)
}

export default { file, zip, resource, name, saveTextAs }
