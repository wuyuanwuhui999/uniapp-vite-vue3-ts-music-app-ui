<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";
import { useStore } from "./stores/useStore";
onLaunch(() => {
  console.log("App Launch");
});
onShow(() => {
  console.log("App Show");
});
onHide(() => {
  console.log("App Hide");
  useStore().reportPlayDuration();// 退出 App（进入后台）时上报播放时长
});
</script>
<style>
	uni-page-body{
		height: 100%;
	}
  scroll-view ::-webkit-scrollbar {
    display: none;
  }
</style>
