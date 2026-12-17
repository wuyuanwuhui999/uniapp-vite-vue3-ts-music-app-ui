<template>
	<scroll-view class="page-wrapper" scroll-y show-scrollbar="false" enablePullDownRefresh  @pullDownRefresh="init"
	>
		<view class="module-block module-block-row user-wrapper">
			<AvaterComponent size="middle"/>
			<view class="use-info">
				<view class="username-row">
					<text class="username">{{store.userData.username}}</text>
					<template v-if="vipInfo.expireTime">
						<text class="vip-tag" :class="{ 'vip-tag-active': !isVipExpired }">VIP</text>
						<text v-if="isVipExpired" class="vip-tag">已过期{{expiredDays}}天</text>
						<text v-else class="vip-tag vip-tag-active">剩余{{remainingDays}}天</text>
					</template>
				</view>
				<text class="sign">{{store.userData.sign}}</text>
			</view>
			<image class="icon-middle icon-shop" @click="useBuyVip" :src="icon_shop"/>
			<image class="icon-middle" @click="useUserEdit" :src="icon_edit"/>
		</view>

		<view class="module-block">
			<MusicTitleComponent @on-fold="useFoldMusicMenu" :is-fold="isFoldMusicMenu" :title="'我的收藏夹'">
				<view class="operate-wrappper">
					<text class="icon-add" @click="useAddDirectory">+</text>
					<image :src="icon_refresh" @click="useFavoriteDirectory(true)" class="icon-small"/>
					<text class="more" v-if="favoriteDirectoryList.length > 5">更多</text>
				</view>
				
			</MusicTitleComponent>
			<view v-show="!isFoldMusicMenu">
				<uni-swipe-action v-if="favoriteDirectoryList.length !== 0">
					<template v-for="item,index in favoriteDirectoryList" :key="item.id">
						<uni-swipe-action-item>
							<view  class="singer-list" @click="useRouter(item)">
								<image v-if="item.cover" class="music-cover" :src="getMusicCover(item.cover)"  />
								<text class="music-cover" v-else>{{item.name.slice(0,1)}}</text>
								<view class="songname-wrapper">
									<text>{{item.name}}</text>
									<text class="total">{{item.total}}首</text>
								</view>
								<image v-if="item.total" class="icon-operate" :src="icon_music_play"/>
								<image class="icon-operate" :src="icon_music_menu"/>
							</view>
							<template v-slot:right>
								<view class="delete-button" @click="useDeleteFavoriteDirectory(index)"><text class="delete-button-text">删除</text></view>
							</template>
						</uni-swipe-action-item>
						<view class="line" v-if="index < favoriteDirectoryList.length -1"></view>
					</template>
				</uni-swipe-action>

				<MusicNoData text="暂无数据，点击刷新" @click="useFavoriteDirectory(true)" v-else/>
			</view>
		</view>

		<view class="module-block">
			<MusicTitleComponent @on-fold="useFoldFavoriteMusic" :is-fold="isFoldFavoriteMusic" :title="'我喜欢的歌曲'">
				<view class="operate-wrappper">
					<image :src="icon_refresh" @click="useFavoriteMusicList(true)" class="icon-small"/>
					<text class="more" v-if="totalFavoriteMusic > 5" @click="useFavoriteMusicMore">更多</text>
				</view>
			</MusicTitleComponent>
			<view v-show="!isFoldFavoriteMusic">
				<uni-swipe-action v-if="favoriteMusicList.length !== 0">
					<template v-for="item,index in favoriteMusicList" :key="item.id">
						<uni-swipe-action-item >
							<view class="singer-list">
								<MusicAvaterComponent type="author" :name="item.songName" :avater="item.cover"/>
								<view class="songname-wrapper">
									<text>{{item.authorName}} - {{item.songName}}</text>
								</view>
								<image class="icon-operate" :src="icon_music_play"/>
								<image class="icon-operate" :src="icon_music_menu"/>
							</view>
							
							<template v-slot:right>
								<view class="delete-button" @click="useDeleteFavoriteMusic(index)"><text class="delete-button-text">删除</text></view>
							</template>
						</uni-swipe-action-item>
						<view class="line" v-if="index < favoriteMusicList.length -1"></view>
					</template>
				</uni-swipe-action>
				<MusicNoData text="暂无数据，点击刷新" @click="useFavoriteMusicList(true)" v-else/>
			</view>
		</view>

		<view class="module-block">
			<MusicTitleComponent @on-fold="useFoldSingList" :is-fold="isFoldSingerList" :title="'我关注的歌手'">
				<view class="operate-wrappper">
					<image :src="icon_refresh" @click="useMyLikeMusicAuthor(true)" class="icon-small"/>
					<text class="more" v-if="totalFavoriteAuthor > 5">更多</text>
				</view>
			</MusicTitleComponent>
			<view v-show="!isFoldSingerList">
				<uni-swipe-action v-if="favoriteAuthorList.length !== 0">
					<template v-for="item,index in favoriteAuthorList" :key="item.id">
						<uni-swipe-action-item >
							<view class="singer-list">
								<MusicAvaterComponent type="author" :name="item.authorName" :avater="item.avatar"/>
								<view class="songname-wrapper">
									<text>{{item.authorName}}</text>
									<text class="total">{{item.total}}首</text>
								</view>
								<image class="icon-operate" :src="icon_music_play"/>
								<image class="icon-operate" :src="icon_music_menu"/>
							</view>
							
							<template v-slot:right>
								<view class="delete-button" @click="useDeleteAuthor(index)"><text class="delete-button-text">删除</text></view>
							</template>
						</uni-swipe-action-item>
						<view class="line" v-if="index < favoriteAuthorList.length -1"></view>
					</template>
				</uni-swipe-action>
				<MusicNoData text="暂无数据，点击刷新" @click="useMyLikeMusicAuthor(true)" v-else/>
			</view>
		</view>

		<view class="module-block module-block-last">
			<MusicTitleComponent @on-fold="useFoldPlayRecord" :is-fold="isFoldPlayRecord" :title="'我听过的歌曲'">
				<view class="operate-wrappper">
					<image :src="icon_refresh" @click="useMusicRecord(true)" class="icon-small"/>
					<text class="more" v-if="totalRecord > 5" @click="useRecordMusicMore">更多</text>
				</view>
			</MusicTitleComponent>
			<view v-show="!isFoldPlayRecord">
				<template v-if="recordMusicList.length !== 0" v-for="item,index in recordMusicList" :key="item.id">
					<view class="singer-list">
						<MusicAvaterComponent type="music" :name="item.songName" :avater="item.cover"/>
						<view class="songname-wrapper">
							<text>{{item.songName}}</text>
							<text class="total">{{formatTime(item.createTime)}}</text>
						</view>
						<image class="icon-operate" :src="icon_music_play"/>
						<image class="icon-operate" :src="icon_music_menu"/>
					</view>
					<view class="line" v-if="index < recordMusicList.length -1"></view>
				</template>
				<MusicNoData @click="useMusicRecord(true)" text="暂无数据，点击刷新" v-else/>
			</view>
		</view>
		<DialogComponent @onClose="showFavoriteDialog = false" v-if="showFavoriteDialog">
			<template #header>
				<text class="comment-header">收藏夹</text>
			</template>
			<template #content>
				<view class="favorite-wrapper">
					<CreateFavoriteDirectoryComponent @on-cancle="showFavoriteDialog = false" @on-sure="useInsertFavoriteDirectory"/>
				</view>
			</template>
		</DialogComponent>
		<DialogComponent @onClose="showVipDialog = false" v-if="showVipDialog">
			<template #header>
				<text class="comment-header">购买会员</text>
			</template>
			<template #content>
				<view class="vip-package-wrapper">
					<view class="vip-package-grid">
						<view class="vip-package-item" :class="{ 'vip-package-item-selected': selectedPackageId === item.id }"
							v-for="item in vipPackageList" :key="item.id" @click="useSelectPackage(item.id)">
							<text class="package-name">{{item.name}}</text>
							<text class="package-price">¥{{item.price}}</text>
							<text class="package-desc">{{item.description}}</text>
						</view>
					</view>
					<view class="buy-button" @click="useBuyPackage">购买</view>
				</view>
			</template>
		</DialogComponent>
		<DialogComponent @onClose="showPayDialog = false" v-if="showPayDialog">
			<template #header>
				<text class="comment-header">确认支付</text>
			</template>
			<template #content>
				<view class="pay-wrapper">
					<text class="pay-title">{{pendingOrder?.packageName}}</text>
					<text class="pay-amount">¥{{pendingOrder?.price}}</text>
					<view class="pay-button" @click="usePayOrder">付款</view>
				</view>
			</template>
		</DialogComponent>
		<PopupComponent ref="popupComponent" :text="dialogText" @on-sure="useDeleteAuthor" @on-cancle="useCloseDialog"></PopupComponent>
	</scroll-view>
</template>

<script setup lang="ts">
	import type { FavoriteDirectoryType,MusicAuthorType,MusicType,VipPackageType,VipOrderType} from "../types";
	import AvaterComponent from "../components/AvaterComponent.vue";
	import { useStore } from "../stores/useStore";
	import MusicTitleComponent from "./MusicTitleComponent.vue";
	import { getFavoriteAuthorService, getMusicRecordService, getFavoriteDirectoryService, deleteFavoriteDirectoryService, deleteFavoriteAuthorService, getMusicLikeService, deleteMusicLikeService, getUserVipInfoService, getVipPackageListService, createVipOrderService, payVipOrderService} from "../service";
	import { reactive, ref, computed} from 'vue';
	import {formatTime,getMusicCover} from '../utils/util';
	import MusicAvaterComponent from './MusicAvaterComponent.vue';
	import MusicNoData from './MusicNoData.vue';
	import DialogComponent from '../components/DialogComponent.vue';
	import CreateFavoriteDirectoryComponent from '../components/CreateFavoriteDirectoryComponent.vue';
	import uniSwipeAction from '@dcloudio/uni-ui/lib/uni-swipe-action/uni-swipe-action.vue';
	import uniSwipeActionItem from '@dcloudio/uni-ui/lib/uni-swipe-action-item/uni-swipe-action-item.vue';
	import uniPopup from '@dcloudio/uni-ui/lib/uni-popup/uni-popup.vue';
	import icon_edit from "../../static/icon_edit.png";
	import icon_shop from "../../static/icon_shop.png";
	import icon_refresh from '../../static/icon_refresh.png';
	import icon_music_play from '../../static/icon_music_play.png';
	import icon_music_menu from '../../static/icon_music_menu.png'
	import PopupComponent from "../components/PopupComponent.vue";

	const store = useStore();
	const favoriteDirectoryList = reactive<Array<FavoriteDirectoryType>>([]);
	const favoriteAuthorList = reactive<Array<MusicAuthorType>>([]);
	const recordMusicList = reactive<Array<MusicType>>([]);
	const showFavoriteDialog = ref<boolean>(false);// 显示音乐收藏弹窗
	const isFoldMusicMenu = ref<boolean>(false);// 是否展开歌单
	const isFoldSingerList = ref<boolean>(false);// 是否展开我关注的歌手
	const isFoldPlayRecord = ref<boolean>(false);// 是否展开我的播放记录
	const popupComponent = ref<null | InstanceType<typeof PopupComponent>>(null);
	const totalRecord = ref<number>(0);// 总记录条数
	const isFoldFavoriteMusic = ref<boolean>(false);// 是否折叠我喜欢的歌曲
	const favoriteMusicList = reactive<Array<MusicType>>([]);// 我喜欢的歌曲
	const totalFavoriteAuthor = ref<number>(0);// 喜欢的歌手总条数
	const totalFavoriteMusic = ref<number>(0);// 我喜欢的歌曲总数
	const dialogText = ref<string>("");
	const deletefavoriteDirectoryIndex = ref<number>(-1);
	const deleteFavoriteAuthorIndex = ref<number>(-1);
	const deleteFavoriteMusicIndex = ref<number>(-1);// 删除我喜欢的音乐

	// 会员信息
	const vipInfo = reactive({
		isVip: false,
		isExpired: false,
		isForever: 0,
		vipLevel: 0,
		startTime: null as string | null,
		expireTime: null as string | null,
		packageId: null as number | null,
		packageName: null as string | null,
		lastOrderNo: null as string | null
	});

	// 购买套餐相关
	const showVipDialog = ref<boolean>(false);// 显示购买套餐弹窗
	const vipPackageList = reactive<Array<VipPackageType>>([]);// 套餐列表
	const selectedPackageId = ref<number>(-1);// 选中的套餐ID
	const buyLoading = ref<boolean>(false);// 下单中，防止重复点击
	const payLoading = ref<boolean>(false);// 支付中，防止重复点击
	const showPayDialog = ref<boolean>(false);// 显示付款弹窗
	const pendingOrder = ref<VipOrderType | null>(null);// 待支付订单

	const DAY_MS = 24 * 60 * 60 * 1000;

	/**
	 * @description: 解析到期时间字符串为时间戳（兼容 "YYYY-MM-DDTHH:mm:ss" 与 "YYYY-MM-DD HH:mm:ss" 两种格式）
	 * @date: 2026-12-15
	 * @author wuwenqiang
	 */
	const parseTime = (time: string | null): number => {
		if (!time) return 0;
		// 统一转成 ISO 格式（空格分隔转成 T），避免 iOS 对 "YYYY-MM-DD HH:mm:ss" 解析失败
		const ts = new Date(time.replace(' ', 'T')).getTime();
		return isNaN(ts) ? 0 : ts;
	};

	// 是否已过期（expireTime 早于当前时间）
	const isVipExpired = computed(() => {
		if (!vipInfo.expireTime) return false;
		const expireTimeMs = parseTime(vipInfo.expireTime);
		return expireTimeMs > 0 && expireTimeMs < Date.now();
	});

	// 已过期天数
	const expiredDays = computed(() => {
		if (!isVipExpired.value) return 0;
		return Math.ceil((Date.now() - parseTime(vipInfo.expireTime)) / DAY_MS);
	});

	// 剩余天数
	const remainingDays = computed(() => {
		if (!vipInfo.expireTime || isVipExpired.value) return 0;
		return Math.ceil((parseTime(vipInfo.expireTime) - Date.now()) / DAY_MS);
	});

	/**
	 * @description: 获取当前用户会员信息
	 * @date: 2026-12-15
	 * @author wuwenqiang
	 */
	const useUserVipInfo = () => {
		getUserVipInfoService().then((res) => {
			Object.assign(vipInfo, res.data);
		});
	}

	/**
	 * @description: 打开购买套餐弹窗
	 * @date: 2026-12-15
	 * @author wuwenqiang
	 */
	const useBuyVip = () => {
		showVipDialog.value = true;
		useGetVipPackageList();
	}

	/**
	 * @description: 获取会员套餐列表
	 * @date: 2026-12-15
	 * @author wuwenqiang
	 */
	const useGetVipPackageList = () => {
		getVipPackageListService().then((res) => {
			vipPackageList.length = 0;
			vipPackageList.push(...res.data);
			// 默认选中推荐套餐，没有推荐则选第一个
			if (vipPackageList.length > 0) {
				const recommend = vipPackageList.find(item => item.isRecommend === 1);
				selectedPackageId.value = (recommend || vipPackageList[0]).id;
			}
		});
	}

	/**
	 * @description: 选中套餐
	 * @date: 2026-12-15
	 * @author wuwenqiang
	 */
	const useSelectPackage = (packageId:number) => {
		selectedPackageId.value = packageId;
	}

	/**
	 * @description: 购买套餐：先创建订单，弹出付款提示
	 * @date: 2026-12-15
	 * @author wuwenqiang
	 */
	const useBuyPackage = () => {
		if (selectedPackageId.value === -1) {
			uni.showToast({ title: '请选择套餐', icon: 'none' });
			return;
		}
		if (buyLoading.value) return;
		buyLoading.value = true;
		createVipOrderService(selectedPackageId.value).then((res) => {
			// 下单成功，弹出付款提示
			pendingOrder.value = res.data;
			showPayDialog.value = true;
		}).finally(() => {
			buyLoading.value = false;
		});
	}

	/**
	 * @description: 支付订单（mock）：点击付款按钮后调用 payVipOrder
	 * @date: 2026-12-15
	 * @author wuwenqiang
	 */
	const usePayOrder = () => {
		if (!pendingOrder.value || payLoading.value) return;
		payLoading.value = true;
		payVipOrderService(pendingOrder.value.orderNo).then((res) => {
			uni.showToast({ title: res.msg || '支付成功', icon: 'none' });
			showPayDialog.value = false;
			showVipDialog.value = false;
			pendingOrder.value = null;
			useUserVipInfo();// 刷新会员信息
		}).finally(() => {
			payLoading.value = false;
		});
	}

	/**
	 * @description: 获取用户歌单
	 * @date: 2024-03-16 23:25
	 * @author wuwenqiang
	 */
	const useFavoriteDirectory = (showLoading:boolean = false)=>{
		if(showLoading)uni.showLoading();
		favoriteDirectoryList.length = 0;
		 getFavoriteDirectoryService(0).then((res)=>{
			favoriteDirectoryList.push(...res.data);
		}).finally(()=>{
			if(showLoading)uni.hideLoading()
		});;
	}

	/**
	 * @description: 获取我关注的歌手
	 * @date: 2024-03-17 22:12
	 * @author wuwenqiang
	 */
	const useMyLikeMusicAuthor = (showLoading:boolean = false)=>{
		if(showLoading)uni.showLoading()
		favoriteAuthorList.length = 0;
		getFavoriteAuthorService(1,5).then((res)=>{
			favoriteAuthorList.push(...res.data);
			totalFavoriteAuthor.value = res.total;
		}).finally(()=>{
			if(showLoading)uni.hideLoading()
		});
	}

	/**
	 * @description: 获取播放记录
	 * @date: 2024-03-17 22:12
	 * @author wuwenqiang
	 */
	const useMusicRecord = (showLoading:boolean = false)=>{
		if(showLoading)uni.showLoading();
		recordMusicList.length = 0
		getMusicRecordService(1,5).then((res)=>{
			recordMusicList.push(...res.data);
			totalRecord.value = res.total;
		}).finally(()=>{
			if(showLoading)uni.hideLoading()
		});
	}

	const init = ()=>{
		useFavoriteDirectory();
		useMyLikeMusicAuthor();
		useMusicRecord();
		useFavoriteMusicList();
		useUserVipInfo();
	}

	/**
	 * @description: 跳转到收藏夹列表
	 * @date: 2024-03-17 22:12
	 * @author wuwenqiang
	 */
	const useRouter = (item:FavoriteDirectoryType) => {
		uni.navigateTo({url: `../pages/MusicFavoriteListPage?data=${encodeURIComponent(JSON.stringify(item))}`});
	}

	/**
	 * @description: 跳转到用户编辑页面
	 * @date: 2025-01-19 12:15
	 * @author wuwenqiang
	 */
	const useUserEdit = ()=>{
		uni.navigateTo({url: `../pages/UserPage`});
	}

	const useAddDirectory = ()=>{
		showFavoriteDialog.value = true
	}

	/**
	 * @description: 创建收藏夹
	 * @date: 2025-03-02 19:38
	 * @author wuwenqiang
	 */
	const useInsertFavoriteDirectory = (favoriteDirectory:FavoriteDirectoryType) => {
		favoriteDirectoryList.unshift(favoriteDirectory);
	}

	/**
	 * @description: 折叠模块
	 * @date: 2025-03-02 19:57
	 * @author wuwenqiang
	 */
	 const useFoldMusicMenu = (isFold:boolean)=>{
		isFoldMusicMenu.value = isFold;
	}

	/**
	 * @description: 折叠模块
	 * @date: 2025-03-02 19:57
	 * @author wuwenqiang
	 */
	 const useFoldSingList = (isFold:boolean)=>{
		isFoldSingerList.value = isFold;
	}

	/**
	 * @description: 折叠模块
	 * @date: 2025-03-02 19:57
	 * @author wuwenqiang
	 */
	const useFoldPlayRecord = (isFold:boolean)=>{
		isFoldPlayRecord.value = isFold;
	}

	/**
	 * @description: 删除收藏夹
	 * @date: 2025-03-03 22:17
	 * @author wuwenqiang
	 */
	const useDeleteFavoriteDirectory = (index:number)=>{
		deletefavoriteDirectoryIndex.value = index;
		dialogText.value = `是否删除收藏夹：${favoriteDirectoryList[index].name}`;
		popupComponent.value?.popup.open('top');
	}

	/**
	 * @description: 删除关注的歌手
	 * @date: 2025-03-03 21:51
	 * @author wuwenqiang
	 */
	 const useDeleteAuthor = (index:number)=>{
		deleteFavoriteAuthorIndex.value = index;
		dialogText.value = `是否删除歌手：${favoriteAuthorList[index].authorName}`;
		popupComponent.value?.popup.open('top');
	}

	/**
	 * @description: 关闭弹窗
	 * @date: 2025-03-03 21:51
	 * @author wuwenqiang
	 */
	const useCloseDialog = ()=>{
		popupComponent.value?.popup.close()
		deletefavoriteDirectoryIndex.value = deleteFavoriteAuthorIndex.value = -1
	}

	/**
	 * @description: 关闭弹窗
	 * @date: 2025-03-03 21:51
	 * @author wuwenqiang
	 */
	const useSureDelete = ()=>{
		uni.showLoading()
		if(deletefavoriteDirectoryIndex.value !== -1){
			deleteFavoriteDirectoryService(favoriteDirectoryList[deletefavoriteDirectoryIndex.value].id).then((res)=>{
				uni.showToast({
					duration:2000,
					position:'center',
					title: res.data > 0 ? '删除成功' : '删除失败'
				})
				favoriteDirectoryList.splice(deletefavoriteDirectoryIndex.value,1);
				deletefavoriteDirectoryIndex.value = -1;
			}).finally(()=>uni.hideLoading())
		}else if(deleteFavoriteAuthorIndex.value !== -1){
			deleteFavoriteAuthorService(favoriteAuthorList[deleteFavoriteAuthorIndex.value].authorId).then((res)=>{
				uni.showToast({
					duration:2000,
					position:'center',
					title: res.data > 0 ? '删除成功' : '删除失败'
				})
				popupComponent.value?.popup.close()
				favoriteAuthorList.splice(deleteFavoriteAuthorIndex.value,1);
			}).finally(()=>{
				uni.hideLoading();
				deleteFavoriteAuthorIndex.value = -1;
			})
		}else {
			deleteMusicLikeService(favoriteMusicList[deleteFavoriteMusicIndex.value].id).then((res)=>{
				uni.showToast({
					duration:2000,
					position:'center',
					title: res.data > 0 ? '删除成功' : '删除失败'
				})
				popupComponent.value?.popup.close();
				favoriteMusicList.splice(deleteFavoriteMusicIndex.value,1);
			}).finally(()=>{
				uni.hideLoading();
				deleteFavoriteMusicIndex.value = -1;
			})
		}
	}

	/**
	 * @description: 我喜欢的歌曲
	 * @date: 2025-03-04 21:47
	 * @author wuwenqiang
	 */
	const useFavoriteMusicList = (showLoading:boolean = false)=>{
		if(showLoading)uni.showLoading();
		favoriteMusicList.length = 0;
		getMusicLikeService(1,5).then((res) => {
			favoriteMusicList.push(...res.data);
			totalFavoriteMusic.value = res.total;
		}).finally(()=>uni.hideLoading())
	}

	/**
	 * @description: 删除我喜欢的歌曲
	 * @date: 2025-03-04 21:47
	 * @author wuwenqiang
	 */
	 const useDeleteFavoriteMusic = (index:number)=>{
		deleteFavoriteMusicIndex.value = index;
		dialogText.value = `是否删除歌曲：${favoriteMusicList[index].songName}`;
		popupComponent.value?.popup.open('top');
	}

	/**
	 * @description: 展开折叠我喜欢的歌曲
	 * @date: 2025-03-04 21:47
	 * @author wuwenqiang
	 */
	const useFoldFavoriteMusic = (isFold:boolean)=>{
		isFoldFavoriteMusic.value = isFold;
	}

	const useFavoriteMusicMore = ()=>{
		uni.navigateTo({url: `../pages/FavoriteMusicPage`});

	}

	const useRecordMusicMore = ()=>{
		uni.navigateTo({url: `../pages/RecordMusicPage`});
	}

	init();

</script>

<style lang="less" scoped>
	@import '../theme/color.less';
	@import '../theme/size.less';
	@import '../theme/style.less';
	.page-wrapper {
		width: 100%;
		height: 100%;
		.comment-header{
			display: block;
			width: 100%;
			height: 100%;
			display: flex;
			align-items: center;
			justify-content: center;
		}
		/deep/.uni-scroll-view-content {
			&::-webkit-scrollbar {
				display: none;
			}
		}
		.user-wrapper{
			align-items: center;
			.use-info{
				margin-left: @md-padding;
				display: flex;
				flex-direction: column;
				flex: 1;
				.username-row{
					display: flex;
					align-items: center;
					flex-wrap: wrap;
				}
				.username{
					font-weight: bold;
				}
				.sign{
					color: @gray-color;
				}
			}
			.vip-tag{
				margin-left: @small-margin;
				padding: 2rpx 8rpx;
				font-size: 20rpx;
				line-height: 1.4;
				border-radius: @btn-border-radius;
				border: 1rpx solid @gray-color;
				color: @gray-color;
				flex-shrink: 0;
				&.vip-tag-active{
					border-color: @primary-color;
					color: @primary-color;
				}
			}
			.icon-shop{
				margin-right: @small-margin;
			}
		}
		
		.icon-add{
			font-size: @md-icon-size;
			color: @gray-color;
			line-height: calc(@md-icon-size / 1.5);
		}
		.singer-list{
			display: flex;
			margin-top: @md-padding;
			align-items: center;
			gap:@md-padding;
			.music-cover{
				background-color: @page-background-color;
				border-radius: 50%;
				display: flex;
				align-items: center;
				justify-content: center;
				margin-left: 0;
			}
			.songname-wrapper{
				display: flex;
				flex-direction: column;
				flex: 1;
				.total{
					color: @gray-color;
				}
			}
			.icon-operate{
				width: @sm-icon-size;
				height: @sm-icon-size;
			}
		}
		.dialog-header{
			display: flex;
			width: 100%;
			justify-content: center;
			align-items: center;
		}
		.favorite-wrapper{
			padding: @md-padding;
		}
		.vip-package-wrapper{
			padding: @md-padding;
			.vip-package-grid{
				display: flex;
				flex-wrap: wrap;
				justify-content: space-between;
				.vip-package-item{
					width: 32%;
					margin-bottom: @small-margin;
					border: 1rpx solid @primary-color;
					border-radius: @md-border-radius;
					padding: @md-padding @small-margin;
					box-sizing: border-box;
					display: flex;
					flex-direction: column;
					align-items: center;
					&.vip-package-item-selected{
						background-color: rgba(255, 174, 0, 0.1);
					}
					.package-name{
						font-size: @normal-font-size;
					}
					.package-price{
						color: @primary-color;
						font-size: @big-font-size;
						font-weight: bold;
						margin: @small-margin 0;
					}
					.package-desc{
						color: @gray-color;
						font-size: 20rpx;
						text-align: center;
					}
				}
			}
			.buy-button{
				margin-top: @md-padding;
				height: @btn-height;
				border-radius: @btn-border-radius;
				background-color: @primary-color;
				color: @white-color;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: @normal-font-size;
			}
		}
		.pay-wrapper{
			padding: @md-padding;
			display: flex;
			flex-direction: column;
			align-items: center;
			.pay-title{
				font-size: @normal-font-size;
			}
			.pay-amount{
				color: @primary-color;
				font-size: @big-font-size;
				font-weight: bold;
				margin: @md-padding 0;
			}
			.pay-button{
				width: 100%;
				height: @btn-height;
				border-radius: @btn-border-radius;
				background-color: @primary-color;
				color: @white-color;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: @normal-font-size;
			}
		}
		.icon-small{
			opacity: 0.2;
		}
		.delete-button{
			display: flex;
			height: 100%;
			flex: 1;
			flex-direction: row;
			justify-content: center;
			align-items: center;
			background-color: @warn-color;
			margin-left: @md-padding;
			.delete-button-text{
				color: @white-color;
				padding: 0 calc(@md-padding * 2);
			}
		}
		.line{
			height: 1rpx;
			margin-top: @md-padding;;
			background-color: @page-background-color;
		}
		.operate-wrappper{
			display: flex;
			gap:@md-padding;
			align-items: center;
			.more{
				color:@gray-color;
				text-decoration: underline;
			}
		}
		
	}
</style>
