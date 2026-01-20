<script setup lang='ts'>
import type { IFileData } from '@/components/FileUpload/type'
import localforage from 'localforage'
import { v4 as uuidv4 } from 'uuid'
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import CustomDialog from '@/components/Dialog/index.vue'
import FileUpload from '@/components/FileUpload/index.vue'
import useStore from '@/store'

const { t } = useI18n()
const limitType = ref('image/*')
const imgUploadToast = ref(0) // 0是不显示，1是成功，2是失败,3是不是图片
const visible = defineModel('visible', {
    type: Boolean,
    required: true,
})
const globalConfig = useStore().globalConfig
const imageDbStore = localforage.createInstance({
    name: 'imgStore',
})
const pendingImages = ref<IFileData[]>([])
const batchUploadDialogRef = ref()

async function handleBatchUpload(fileDataList: IFileData[]) {
    // 过滤非图片文件
    const validImages = fileDataList.filter(file => /image*/.test(file.type || ''))
    if (validImages.length !== fileDataList.length) {
        imgUploadToast.value = 3
    }
    pendingImages.value = validImages
}

async function getImageDbStore() {
    const keys = await imageDbStore.keys()
    if (keys.length > 0) {
        imageDbStore.iterate((value: { fileName: string, data: Blob }, key: string) => {
            globalConfig.addImage({
                id: key,
                name: value.fileName,
                url: 'Storage',
            })
        })
    }
}

async function submitBatchUpload() {
    if (pendingImages.value.length === 0)
        return

    let successCount = 0
    for (const imageData of pendingImages.value) {
        const { data, fileName } = imageData
        const uniqueId = uuidv4()
        try {
            await imageDbStore.setItem(uniqueId, {
                data,
                fileName,
            })
            successCount++
        }
        catch {
            // 忽略单个失败
        }
    }

    if (successCount > 0) {
        imgUploadToast.value = 1
        getImageDbStore()
        pendingImages.value = []
    }
    else {
        imgUploadToast.value = 2
    }
}

function removeImage(index: number) {
    pendingImages.value.splice(index, 1)
}

watch(visible, (newVal) => {
    if (newVal) {
        batchUploadDialogRef.value.showDialog()
        pendingImages.value = []
    }
})
</script>

<template>
  <div class="toast toast-top toast-end">
    <div v-if="imgUploadToast === 2" class="alert alert-error">
      <span>{{ t('error.uploadFail') }}</span>
    </div>
    <div v-if="imgUploadToast === 1" class="alert alert-success">
      <span>{{ t('error.uploadSuccess') }}</span>
    </div>
    <div v-if="imgUploadToast === 3" class="alert alert-error">
      <span>{{ t('error.notImage') }}</span>
    </div>
  </div>
  <CustomDialog
    ref="batchUploadDialogRef"
    v-model:visible="visible"
    :title="t('dialog.batchUploadImageTitle')"
    :submit-func="submitBatchUpload"
    class=""
  >
    <template #content>
      <div class="flex flex-col items-center gap-4 w-full px-12">
        <FileUpload v-if="visible && pendingImages.length === 0" :limit-type="limitType" :multiple="true" @upload-files="handleBatchUpload" />
        <div v-if="pendingImages.length > 0" class="w-full max-h-64 overflow-y-auto">
          <ul class="space-y-2">
            <li v-for="(img, index) in pendingImages" :key="index" class="flex items-center gap-4 p-2 bg-base-200 rounded">
              <span class="flex-1 truncate">{{ img.fileName }}</span>
              <button class="btn btn-xs btn-error" @click="removeImage(index)">
                {{ t('button.delete') }}
              </button>
            </li>
          </ul>
        </div>
        <div v-if="pendingImages.length > 0" class="text-sm text-gray-500">
          {{ t('data.selectedCount', { count: pendingImages.length }) }}
        </div>
      </div>
    </template>
  </CustomDialog>
</template>

<style scoped>

</style>
