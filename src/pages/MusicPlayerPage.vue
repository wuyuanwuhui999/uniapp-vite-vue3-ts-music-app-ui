<template>
	<view class="play-wrapper" @click="showLoopMenu = false">
		<image class="icon-small icon-back" @click="useBack" :src="icon_back_white"/>
		<view class="song-bg" :style="`background-image: url(${store.musicItem.cover ? getMusicCover(store.musicItem.cover) : defaultCover})`"></view>
		<view class="play-controller-wrapper">
			<text class="song-name">{{store.musicItem.songName}}</text>
			<view class="circle-wrapper">
				<view class="inner-circle" :style="{transform:`rotate(${angle}deg)`}">
					<view class="song-cover" :style="{backgroundImage: `url(${store.musicItem.cover ? getMusicCover(store.musicItem.cover) : defaultCover})`}" />
				</view>
			</view>
			<scroll-view :scroll-into-view="'lyric' + currentLineNum" class="lyrice-scroll-wrapper" scroll-y
				show-scrollbar="false">
				<view class="lyric-wrapper" v-if="currentLyric">
					<text :id="'lyric'+index" :key="'lyric-index' + store.musicItem.id + index" class="text"
						:class="{'current': currentLineNum ===index}"
						v-for="(line,index) in currentLyric.lines">{{line.txt}}</text>
				</view>
				<text v-else>暂无歌词</text>
			</scroll-view>
			<text class="singer">{{store.musicItem.authorName}}</text>
			<view class="play-operate-wrapper">
				<image class="icon-middle" @click.stop="useLike"
					:src="store.musicItem.isLike ? likeActiveIcon : likeIcon" />
				<image class="icon-middle" @click="useShare" :src="icon_share_music" />
				<image @click.stop="useComment" class="icon-middle" :src="icon_music_comments" />
				<image class="icon-middle" @click="showFavoriteDialog = true"
					:src="isFavorite ? favoriteActiveIcon: favoriteIcon" />
				<!-- vip 图标：会员/已购显示 active（不可点击），非会员未购显示 vip（可点击购买） -->
				<image v-if="store.musicItem.needVip === 1 && (store.musicItem.isVip || store.musicItem.isPurchased)"
					class="icon-middle" :src="icon_vip_active" />
				<image v-else-if="store.musicItem.needVip === 1" class="icon-middle" @click.stop="onBuyVip"
					:src="icon_vip" />
			</view>
			<view class="play-progress-wrapper">
				<text class="play-time">{{currentTime}}</text>
				<slider @change="useChange" class="slider-bar" :value="percent" block-size="20" activeColor="#fff"
					backgroundColor="rgba(255,255,255,0.2)" />
				<text class="play-time">{{formatSecond(store.musicItem.duration || store.audio.duration)}}</text>
			</view>
			<view class="toggle-wrapper">
				<view class="play-menu-item">
					<image @click.stop="useShowMenu" class="icon-loop" :src="loopMap[store.loop]" />
					<view class="loop-menu" v-show="showLoopMenu">
						<view class="loop-item" @click="useToggleLoopMenu(LoopModeEnum.ORDER)">
							<image class="icon-loop" :src="icon_music_order" />
							<text class="loop-name">顺序播放</text>
						</view>
						<view class="loop-item" @click="useToggleLoopMenu(LoopModeEnum.REPEAT)">
							<image class="icon-loop" :src="icon_music_loop" />
							<text class="loop-name">单曲循环</text>
						</view>
						<view class="loop-item" @click="useToggleLoopMenu(LoopModeEnum.RANDOM)">
							<image class="icon-loop" :src="icon_music_random" />
							<text class="loop-name">随机播放</text>
						</view>
					</view>
				</view>
				<image class="play-menu-item" @click.stop="onTabMusic(TabEnum.PREV)" :src="icon_music_prev" />
				<view @click.stop="store.usePlay(!store.isPlaying)" class="play-circle">
					<image class="play-menu-item" :src="store.isPlaying ? playingIcon : pauseIcon" />
				</view>
				<image class="play-menu-item" @click.stop="onTabMusic(TabEnum.NEXT)" :src="icon_music_next" />
				<image class="play-menu-item" :src="icon_music_play_menu" />
			</view>
		</view>
		<DialogComponent @onClose="showCommentDialog = false" v-if="showCommentDialog">
			<template #header><text class="comment-header">{{commentTotal}}条评论</text></template>
			<template #content>
				<!-- 公共评论组件，relationId表示音乐的id, category表示类型，commentList表示评论列表-->
				<CommentComponent @onSend="useUpdateTotal" :isShowInput="true" :relationId="store.musicItem.id"
					:category='CommentEnum.MUSIC' :commentList="commentList"></CommentComponent>
			</template>
		</DialogComponent>

		<!-- 音乐收藏弹窗 -->
		<DialogComponent @onClose="showFavoriteDialog = false" v-if="showFavoriteDialog">
			<template #header>
				<text class="comment-header">收藏夹</text>
			</template>
			<template #content>
				<!-- 公共收藏组件，useFavorite点击收藏之后执行的事件，musicId表示音乐的id，isFavorite表示音乐是否已经收藏过-->
				<FavoriteDirectoryComponent @useFavorite="useMusicFavorite" :isFavorite="isFavorite"
					:musicId="store.musicItem.id" />
			</template>
		</DialogComponent>

		<!-- 单曲购买弹窗 -->
		<DialogComponent @onClose="showBuyDialog = false" v-if="showBuyDialog">
			<template #header>
				<text class="comment-header">购买歌曲</text>
			</template>
			<template #content>
				<view class="buy-wrapper">
					<text class="buy-song">{{ store.musicItem.songName }}</text>
					<text class="buy-author">{{ store.musicItem.authorName }}</text>
					<text class="buy-price">价格：¥{{ buyOrder?.price ?? store.musicItem.price }}</text>
					<view class="buy-btn" @click="buyOrder?.orderNo ? onPayOrder() : onConfirmBuy()">
						{{ buyOrder?.orderNo ? '立即付款' : '确定' }}
					</view>
				</view>
			</template>
		</DialogComponent>
	</view>
</template>

<script setup lang="ts">
	import { ref,onMounted, onUnmounted, reactive, onActivated, onDeactivated, watch } from 'vue';
	import Lyric from 'lyric-parser';
	import defaultCover from '../../static/default_cover.jpg'; 
	import { useStore } from "../stores/useStore";
	import { LoopModeEnum, CommentEnum, TabEnum } from '../common/enum';
	import { formatSecond,getMusicCover } from '../utils/util';
	import playingIcon from '../../static/icon_music_playing.png';
	import pauseIcon from '../../static/icon_music_play_white.png';
	import likeIcon from '../../static/icon_music_collect.png';
	import likeActiveIcon from '../../static/icon_collection_active.png';
	import favoriteIcon from '../../static/icon_favorite.png';
	import favoriteActiveIcon from '../../static/icon_full_star.png';
	import type { CommentType, MusicType, MusicOrderType } from '../types';
	import { insertMusicLikeService, deleteMusicLikeService, getTopCommentListService, getCommentCountService, isMusicFavoriteService, getPendingMusicOrderService, createMusicOrderService, payMusicOrderService } from '../service';
	import icon_music_order from '../../static/icon_music_order.png';
	import icon_music_loop from '../../static/icon_music_loop.png';
	import icon_music_random from '../../static/icon_music_random.png';
	import DialogComponent from '../components/DialogComponent.vue';
	import CommentComponent from '../components/CommentComponent.vue';
	import FavoriteDirectoryComponent from '../components/FavoriteDirectoryComponent.vue';
	import icon_share_music from "../../static/icon_share_music.png";
	import icon_music_comments from "../../static/icon_music_comments.png";
	import icon_music_prev from "../../static/icon_music_prev.png";
	import icon_music_next from "../../static/icon_music_next.png";
	import icon_music_play_menu from "../../static/icon_music_play_menu.png";
	import icon_back_white from '../../static/icon_back_white.png';
	import icon_vip from '../../static/icon_vip.png';
	import icon_vip_active from '../../static/icon_vip_active.png';
	

	const angle = ref<number>(0);// 旋转的角度
	const percent = ref<number>(0);// 播放进度
	const currentTime = ref<string>('');// 当前播放的时间
	const currentLyric = ref<any>(null);// 歌词兑现
	const currentLineNum = ref<number>(0);// 歌词播放的当前行
	const showLoopMenu = ref<boolean>(false);// 显示循环播放选择菜单
	const showCommentDialog = ref<boolean>(false);// 显示评论弹窗
	const commentList = reactive<Array<CommentType>>([]);//
	const pageNum = ref<number>(1);// 评论分页
	const commentTotal = ref<number>(0);// 评论总数
	const isFavorite = ref<boolean>(false);// 是否已经收藏
	const showFavoriteDialog = ref<boolean>(false);// 显示音乐收藏弹窗
	const showBuyDialog = ref<boolean>(false);// 显示单曲购买弹窗
	const buyOrder = ref<MusicOrderType | null>(null);// 当前订单（下单后或待支付订单）
	const buyLoading = ref<boolean>(false);// 购买中
	const pageSize = 20;
	const store = useStore();
	let musicModel : MusicType | null = null;// 当前歌曲
	let isActivePage : boolean = true;// 页面是否激活

	let loading = false;

	// 循环模式
	const loopMap = {
		[LoopModeEnum.ORDER]: icon_music_order,
		[LoopModeEnum.REPEAT]: icon_music_loop,
		[LoopModeEnum.RANDOM]: icon_music_random,
	};

	/**
	 * @description: 头像旋转
	 * @date: 2024-05-10 22:10
	 * @author wuwenqiang
	 */
	const useRotate = () => {
		console.log(111)
		currentTime.value = formatSecond(store.audio.currentTime);
		// 总时长用 getMusicDetail 返回的 duration（试听歌曲音频只播一半，完整时长仍是 duration）
		percent.value = (store.audio.currentTime / (store.musicItem.duration || store.audio.duration)) * 100
		angle.value += 5
		angle.value = angle.value === 360 ? 0 : angle.value;
		currentLyric.value.seek(Math.floor(store.audio.currentTime * 1000))
	}

	/**
	 * @description: 显示循环模式的菜单
	 * @date: 2024-05-17 22:53
	 * @author wuwenqiang
	 */
	const useShowMenu = () => {
		showLoopMenu.value = !showLoopMenu.value;
	}

	/**
	 * @description: 切换循环模式
	 * @date: 2024-05-17 22:54
	 * @author wuwenqiang
	 */
	const useToggleLoopMenu = (loop : LoopModeEnum) => {
		showLoopMenu.value = false;
		store.setLoop(loop);
	}

	/**
	 * @description: 随机切换歌曲
	 * @date: 2024-06-15 00:33
	 * @author wuwenqiang
	 */
	const useRandomTabMusic = (direct : TabEnum) => {
		if(direct === TabEnum.NEXT){
			const randomIndex = Math.floor(Math.random() * store.unPlayMusicList.length);
			store.setMusic(store.unPlayMusicList[randomIndex]);
		}else{
			store.randomTabPrev();
		}
		useLyric();
	}

	/**
	 * @description: 切换歌曲进度
	 * @date: 2024-05-12 11:45
	 * @author wuwenqiang
	 */
	 const useChange = (event : Event) => {
		store.audio.seek( (store.audio.duration * 60 / 100));  // 关键：调用音频跳转方法
		store.audio.currentTime =  (store.audio.duration * 60 / 100)
	}

	/**
	 * @description: 切换歌曲
	 * @date: 2024-06-15 00:24
	 * @author wuwenqiang
	 */
	const onTabMusic = (direct : TabEnum) => {
		if (store.loop === LoopModeEnum.ORDER || store.loop === LoopModeEnum.REPEAT) {
			useTabMusic(direct);
		} else {
			useRandomTabMusic(direct);
		}
	}

	/**
	 * @description: 设置歌词
	 * @date: 2024-05-12 11:45
	 * @author wuwenqiang
	 */
	const useLyric = () => {
		if (!store.musicItem?.lyrics) return currentLyric.value = null;
		// 使用lyric-parse解析歌词
		currentLyric.value = new Lyric(store.musicItem.lyrics, ({ lineNum = 0 }) => {
			currentLineNum.value = lineNum;// 设置歌词播放的当前行
		});
	}

	/**
	 * @description: 切换歌曲
	 * @date: 2025-01-10 11:45
	 * @author wuwenqiang
	 */
	const useTabMusic = (direct : TabEnum) => {
		let { playIndex, musicList } = store;// 从状态管理中获取播放的下标和播放的歌曲列表
		if (direct === TabEnum.PREV) {// 如果是切换上一首
			if (playIndex === 0) {// 如果下标为0，
				store.resetplayMusicList();// 重置一下播放列表
				playIndex = musicList.length - 1;// 播放下标为最后一首歌曲
			} else {
				playIndex--;// 如果下标不是0，点击上一首，设置上一个歌曲的下标
			}
		} else if (store.playIndex === store.musicList.length - 1) {// 如果是切换下一首歌曲，而且当前播放是最后一首歌曲
			store.resetplayMusicList();// 重置一下播放列表
			playIndex = 0;// 播放到最后一首歌曲，点击下一步切换到第一首歌曲
		} else {
			playIndex++;// 如果不是最后一首歌，设置下一首歌曲的下标
		}
		store.setMusicPlayIndex(playIndex);// 通过歌曲下标，设置播放器的播放地址
	}

	/**
	 * @description: 添加或者取消点赞
	 * @date: 2024-05-12 11:45
	 * @author wuwenqiang
	 */
	const useLike = () => {
		if (loading) return;
		loading = true;
		if (store.musicItem.isLike) {
			deleteMusicLikeService(store.musicItem.id).then((res) => {
				if (res.data > 0) {
					store.musicItem.isLike = 0;
					uni.showToast({
						duration: 2000,
						position: 'center',
						title: '取消点赞成功'
					})
				}

			}).finally(() => loading = false)
		} else {
			insertMusicLikeService(store.musicItem.id).then(res => {
				if (res.data > 0) {
					store.musicItem.isLike = 1;
					uni.showToast({
						duration: 2000,
						position: 'center',
						title: '点赞成功'
					})
				}
			}).catch((err) => {// 点赞失败，弹出接口返回的msg信息
				uni.showToast({
					duration: 2000,
					position: 'center',
					title: err.msg
				})
			}).finally(() => loading = false)
		}
	}

	/**
	 * @description: 评论组件
	 * @date: 2024-05-12 11:45
	 * @author wuwenqiang
	 */
	const useComment = () => {
		// 根据音乐id和类型分页查询一级评论列表
		getTopCommentListService(store.musicItem.id, CommentEnum.MUSIC, pageNum.value, pageSize).then(res => {
			commentTotal.value = res.total;// 记录总数
			commentList.splice(0, commentList.length, ...res.data);// 渲染评论列表
			showCommentDialog.value = true;// 显示评论弹窗
		});
	}

	/**
	 * @description: 更新总数
	 * @date: 2024-05-12 11:45
	 * @author wuwenqiang
	 */
	const useUpdateTotal = () => getCommentCountService(store.musicItem.id, CommentEnum.MUSIC).then(res => commentTotal.value = res.data)

	/**
	 * @description: 歌曲播放完成之后切换歌曲
	 * @date: 2024-05-17 22:54
	 * @author wuwenqiang
	 */
	store.audio.onEnded(() => {
		// 播放完成，先上报当前歌曲的播放时长
		store.reportPlayDuration();
		// 试听歌曲（非会员遇到会员歌曲）播放完直接播放下一首，不循环
		if (store.musicItem.isPreview) {
			if (store.loop === LoopModeEnum.RANDOM) {
				useRandomTabMusic(TabEnum.NEXT);
			} else {
				useTabMusic(TabEnum.NEXT);
			}
			return;
		}
		switch (store.loop) {
			case LoopModeEnum.REPEAT:
				// 单曲循环：重新播放，不重复调用 getMusicDetail
				store.audio.play()
				store.insertMusicRecord()
				break;
			case LoopModeEnum.RANDOM:
				useRandomTabMusic(TabEnum.NEXT);
				break;
			default:
				useTabMusic(TabEnum.NEXT);
		}
	});

	/**
	 * @description: 查询音乐是否收藏
	 * @date: 2024-06-25 22:08
	 * @author wuwenqiang
	 */
	const useIsMusicFavorite = () => {
		isFavorite.value = false;
		isMusicFavoriteService(store.musicItem.id).then(res => isFavorite.value = res.data > 0);
	}

	/**
	 * @description: 音乐收藏或取消收藏
	 * @date: 2024-06-25 22:08
	 * @author wuwenqiang
	 */
	const useMusicFavorite = (isMusicFavorite : boolean) => {
		isFavorite.value = isMusicFavorite;// 音乐添加收藏或者取消收藏标志
		showFavoriteDialog.value = false;// 关闭音乐收藏弹窗
	}

	/**
	 * @description: 分享到音乐圈
	 * @date: 2024-06-25 22:08
	 * @author wuwenqiang
	 */
	const useShare = () => {
		store.setShareMusicItem(store.musicItem)
		uni.navigateTo({
			url: `../pages/MusicSharePage`
		});
	}

	/**
	 * @description: 返回
	 * @date: 2025-03-09 22:08
	 * @author wuwenqiang
	 */
	const useBack = ()=>{
		uni.navigateBack();
	}

	/**
	 * @description: 点击 vip 图标，查询待支付订单并弹出购买弹窗
	 * @date: 2026-12-26
	 * @author wuwenqiang
	 */
	const onBuyVip = () => {
		getPendingMusicOrderService(store.musicItem.id).then((res) => {
			const data = res.data;
			if (data?.hasPendingOrder) {
				// 有待支付订单：直接显示订单信息和「立即付款」按钮
				buyOrder.value = data;
			} else {
				// 无待支付订单：显示「确定」按钮（下单）
				buyOrder.value = null;
			}
			showBuyDialog.value = true;
		});
	}

	/**
	 * @description: 确定下单（创建单曲订单），下单成功后确定按钮变立即付款
	 * @date: 2026-12-26
	 * @author wuwenqiang
	 */
	const onConfirmBuy = () => {
		if (buyLoading.value) return;
		buyLoading.value = true;
		createMusicOrderService(store.musicItem.id).then((res) => {
			buyOrder.value = res.data;// 下单成功，确定按钮变立即付款
		}).finally(() => {
			buyLoading.value = false;
		});
	}

	/**
	 * @description: 立即付款（mock 支付单曲订单），支付成功后 icon 变 active 并播放完整歌曲
	 * @date: 2026-12-26
	 * @author wuwenqiang
	 */
	const onPayOrder = () => {
		const orderNo = buyOrder.value?.orderNo;
		if (!orderNo || buyLoading.value) return;
		buyLoading.value = true;
		payMusicOrderService(orderNo).then((res) => {
			uni.showToast({ title: res.msg || '支付成功', icon: 'none' });
			showBuyDialog.value = false;
			buyOrder.value = null;
			// 支付成功后重新拉取详情（已购，拿到完整播放地址）并播放完整歌曲
			store.loadPlayUrlAndPlay(store.musicItem, true);
		}).finally(() => {
			buyLoading.value = false;
		});
	}

	store.audio.onTimeUpdate(useRotate);

	watch(() => store.musicItem,
		(newVal) => {
			if (!isActivePage) return;// 如果是进入缓存页面，不查询歌词和收藏
			musicModel = newVal;
			useLyric();
			useIsMusicFavorite();
		}
	);

	onMounted(()=>{
		useLyric();
		useIsMusicFavorite();
	});
	

	onUnmounted(() => {
		store.audio.offTimeUpdate(useRotate);
	})

	onActivated(() => {
		isActivePage = true;
		if (musicModel !== store.musicItem) {// 从缓存中唤醒
			useLyric();
		}
		store.audio.onTimeUpdate(useRotate);
	})

	onDeactivated(() => {
		isActivePage = false;// 进入缓存
		store.audio.offTimeUpdate(useRotate);// 移除监听
	});
</script>

<style lang="less">
	@import '../theme/color.less';
	@import '../theme/size.less';
	@import '../theme/style.less';

	.play-wrapper {
		width: 100%;
		height: 100%;
		position: relative;
		.icon-back{
			position: absolute;
			left: @md-padding;
			top: calc(@md-padding * 2);
			opacity: 1;
			z-index: 2;
		}
		.song-bg {
			width: 100%;
			height: 100%;
			filter: blur(@background-blur);
			background-size: 100% 100%;
			position: absolute;
			top: 0;
			left: 0;
		}

		.play-controller-wrapper {
			display: flex;
			flex-direction: column;
			width: 100%;
			height: 100%;
			align-items: center;
			position: relative;
			z-index: 1;

			.song-name {
				font-size: @font-size-big;
				font-weight: bolder;
				color: #fff;
				margin-top: @md-padding;
			}

			.circle-wrapper {
				width: @play-circle-size;
				height: @play-circle-size;
				border-radius: 50%;
				margin-top: @middle-avater;
				background-color: rgba(0, 0, 0, 0.1);
				padding: @middle-margin;
				overflow: hidden;

				.inner-circle {
					width: 100%;
					height: 100%;
					border-radius: 50%;
					box-sizing: border-box;
					padding: @middle-avater;
					background-image: linear-gradient(to top, #000, @linear-gradient 50%, #000);

					.song-cover {
						width: 100%;
						height: 100%;
						border-radius: 50%;
						background-size: 100% 100%;
					}
				}
			}

			.lyrice-scroll-wrapper {
				width: 100%;
				display: flex;
				flex-direction: column;
				padding-top: @md-padding;
				color: @white-background-color;
				font-weight: bold;
				height: 0;
				flex: 1;
				text-align: center;
				.lyric-wrapper {
					width: 80%;
					margin: 0 auto;
					overflow: hidden;
					text-align: center;
					flex-direction: column;
					display: flex;

					.text {
						color: @white-background-color;
						opacity: 0.5;

						&.current {
							opacity: 1;
						}
					}
				}

				/deep/.uni-scroll-view::-webkit-scrollbar {
					display: none;
				}

				.lyrice-text {
					text-align: center;
					opacity: 0.5;
					padding-bottom: @md-padding;

					&.lyrice-text-active {
						opacity: 1;
					}
				}
			}

			.singer {
				width: 80%;
				color: @white-background-color;
				text-align: center;
				text-decoration: underline;
			}

			.play-operate-wrapper {
				width: 80%;
				display: flex;
				justify-content: space-between;
				padding-top: @md-padding;

				.icon-middle {
					width: @md-icon-size;
					height: @md-icon-size;
				}
			}

			.play-progress-wrapper {
				width: 100%;
				padding: @md-padding;
				margin-top: @md-padding;
				box-sizing: border-box;
				display: flex;

				.play-time {
					opacity: 0.8;
					color: @white-background-color;
				}

				.slider-bar {
					flex: 1;
					margin: 0 @md-padding;
				}
			}

			.toggle-wrapper {
				display: flex;
				width: 90%;
				justify-content: space-around;
				margin-bottom: @md-padding ;
				align-items: center;

				.play-menu-item,
				.icon-loop {
					position: relative;
					width: @md-icon-size;
					height: @md-icon-size;

					.loop-menu {
						position: absolute;
						width: @popup-menu-width;
						left: 0;
						bottom: 100%;
						height: @popup-menu-width;
						display: flex;
						flex-direction: column;
						background: @black-background-color;
						opacity: 0.8;
						border-radius: @md-border-radius;
						z-index: 2;

						.loop-item {
							flex: 1;
							display: flex;
							align-items: center;
							padding-left: @md-padding;

							.loop-name {
								padding-left: @md-padding;
								color: @white-background-color;
							}
						}
					}
				}

				.play-circle {
					width: @big-avater;
					height: @big-avater;
					border-radius: 50%;
					border: @border-size solid @white-background-color;
					display: flex;
					justify-content: center;
					align-items: center;
				}
			}
		}

		.comment-header {
			width: 100%;
			height: 100%;
			display: flex;
			justify-content: center;
			align-items: center;
			background: @white-color;
		}

		.buy-wrapper {
			flex: 1;
			background: @page-background-color;
			padding: @md-padding;
			display: flex;
			flex-direction: column;
			align-items: center;

			.buy-song {
				font-size: @font-size-big;
				font-weight: bold;
				text-align: center;
				margin-top: @middle-margin;
			}

			.buy-author {
				font-size: @font-size-normal;
				color: @sub-title-color;
				margin-top: @small-margin;
			}

			.buy-price {
				font-size: @font-size-big;
				color: @primary-color;
				margin-top: @middle-margin;
			}

			.buy-btn {
				width: 100%;
				height: @btn-height;
				line-height: @btn-height;
				text-align: center;
				background-color: @primary-color;
				color: @white-color;
				border-radius: @big-border-radius;
				margin-top: auto;
				margin-bottom: @md-padding;
			}
		}

		}
		</style>