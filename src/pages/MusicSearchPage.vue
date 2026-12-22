<template>
	<view class="page-wrapper" scroll-y show-scrollbar="false">
		<view class="page-header">
			<image class="icon-back" @click="useBack" :src="icon_back"/>
			<view class="mode-wrapper">
				<view class="mode-item mode-item-title" @click="useShowModeDialog">
					<text class="mode-text">{{ searchMode === 'smart' ? '智能搜索' : '普通搜索' }}</text>
					<image class="icon-down" :src="icon_down"/>
				</view>
				<template v-if="searchMode === 'smart'">
					<text class="mode-separator">｜</text>
					<view class="mode-item mode-item-model" @click="useShowModelDialog">
						<text class="model-name">{{ currentModelName }}</text>
						<image class="icon-down" :src="icon_down"/>
					</view>
				</template>
			</view>
			<view class="icon-back"/>
		</view>
		<view class="page-body">
			<view class="module-block module-block-row">
				<view class="search-input-wrapper">
					<input class="search-input" v-model="keyword" :placeholder="placeholder" />
					<image @click="useClear" v-if="keyword" class="icon-clear" :src="icon_clear" />
				</view>
				<text class="search-btn" @click="useSearch">搜索</text>
			</view>

			<template v-if="searching">
				<scroll-view v-if="!loading" scroll-y class="scroll-list" show-scrollbar="false" @scrolltolower="onScrolltolower">
					<view class="module-block module-block-last" >
						<!-- <view v-for="item in searchMusicList" :key="item.id" class="scroll-view-item">
							<MusicAvaterComponent type="music" class="song-cover" :name="item.songName" :avater="item.cover"/>
							<view class="name-wrapper">
								<text class="song-name">{{ item.songName }}</text>
								<text class="author-name">{{ item.authorName }}</text>
							</view>
							<image @click="usePlayMusic(item)" class="icon-play" :src=" store.isPlaying && store.musicItem.id === item.id ? playingIcon : pauseIcon" />
							<image class="icon-play" :src="item.isLike ? isLikeActiveIcon : isLikeIcon" />
							<image class="icon-play" :src="icon_music_menu" />
						</view> -->
						<MusicClassifyListComponent class="component-gap" @onPlayMusic="usePlayMusic" :musicList = 'searchMusicList' :classifyName = '"搜索"'/>
					</view>
					<text class="footer">{{ total >= pageNum * PAGE_SIZE ? '正在加载更多' : '已经到底了'}}</text>
				</scroll-view>
			</template>
			<template v-else>
				<view class="module-block" style="padding-right: 0;">
					<TitleComponent title="历史记录" />
					<view class="record-list">
						<template v-if="searchRecordList.length > 0">
							<text @click="useLabelSearch(item)" class="record-item" v-for="item,index in searchRecordList"
								:key="item+index">{{item}}</text>
						</template>
						<text v-else class="no-data">暂无搜索记录</text>
					</view>
				</view>
			</template>
		</view>

		<OptionsDialog ref="searchModeDialog" @onCheck="onCheckMode" :options="searchModeOptions"/>
		<OptionsDialog ref="modelDialog" @onCheck="onCheckModel" :options="modelOptions"/>
	</view>
</template>

<script setup lang="ts">
	import { reactive, ref, computed, defineAsyncComponent } from 'vue';
	import type { MusicType, ChatModelType, OptionInterce } from '../types';
	import { MUSIC_SEARCH_STORAGE_KEY, PAGE_SIZE, COMPANY_ID } from '../common/constant';
	import TitleComponent from '../components/TitleComponent.vue';
	import { searchMusicService, getModelListService } from '../service';
	import { useStore } from "../stores/useStore";
	import icon_back from '../../static/icon_back.png';
	import icon_down from '../../static/icon_down.png';
	import icon_arrow from '../../static/icon_arrow.png';
	import icon_clear from '../../static/icon_clear.png';
	import { onLoad } from '@dcloudio/uni-app'; 
	import MusicClassifyListComponent from '../components/MusicClassifyListComponent.vue';

	const OptionsDialog = defineAsyncComponent(()=>import('../components/OptionsDialog.vue'))

	const store = useStore();

	const searchRecordList = reactive<Array<string>>([]);
	const placeholder = ref<string>("");
	const searchMusicList = reactive<Array<MusicType>>([]);
	const searching = ref<boolean>(false);
	const loading = ref<boolean>(false);
	const keyword = ref<string>("");
	const pageNum = ref<number>(1);
	const pageSize = ref<number>(20);
	const total = ref<number>(0);

	// 搜索模式（normal 普通搜索 / smart 智能搜索）
	const searchMode = ref<'normal' | 'smart'>('normal');
	// 模型列表（智能搜索用）
	const modelList = reactive<Array<ChatModelType>>([]);
	// 当前选中的模型下标
	const activeModelIndex = ref<number>(0);
	// 搜索模式选择弹窗
	const searchModeDialog = ref<null | InstanceType<typeof OptionsDialog>>(null);
	// 模型列表弹窗
	const modelDialog = ref<null | InstanceType<typeof OptionsDialog>>(null);
	// 搜索模式选项
	const searchModeOptions = reactive<Array<OptionInterce>>([
		{ text: '普通搜索', value: 'normal' },
		{ text: '智能搜索', value: 'smart' },
	]);
	// 模型选项
	const modelOptions = reactive<Array<OptionInterce>>([]);

	// 当前选中模型的名称（未加载到模型时显示占位）
	const currentModelName = computed(() => {
		return modelList[activeModelIndex.value]?.modelName || '模型加载中';
	});

	onLoad((option)=>{
		placeholder.value = decodeURIComponent(option!.keyword) as string
		useLoadModels();
	})

	uni.getStorage({ key: MUSIC_SEARCH_STORAGE_KEY }).then(res => {
		if (res) {
			searchRecordList.push(...res.data.split(","))
		}
	})

	/**
	 * @description: 拉取智能搜索可用的模型列表（取第一条作为默认模型）
	 * @date: 2026-12-10
	 * @author wuwenqiang
	 */
	const useLoadModels = () => {
		if (modelList.length > 0) return;
		getModelListService(COMPANY_ID).then((res) => {
			modelList.push(...res.data);
			res.data.forEach((item, index) => modelOptions.push({ text: item.modelName, value: index }));
			activeModelIndex.value = 0;
		});
	}

	/**
	 * @description: 弹出搜索模式选择
	 * @date: 2026-12-10
	 * @author wuwenqiang
	 */
	const useShowModeDialog = () => {
		(searchModeDialog.value?.$refs.popup as any)?.open('bottom');
	}

	/**
	 * @description: 弹出模型选择
	 * @date: 2026-12-10
	 * @author wuwenqiang
	 */
	const useShowModelDialog = () => {
		(modelDialog.value?.$refs.popup as any)?.open('bottom');
	}

	/**
	 * @description: 选择搜索模式
	 * @date: 2026-12-10
	 * @author wuwenqiang
	 */
	const onCheckMode = (mode: string | number) => {
		searchMode.value = mode as 'normal' | 'smart';
		// 切到智能搜索时确保模型列表已加载
		if (mode === 'smart' && modelList.length === 0) {
			useLoadModels();
		}
	}

	/**
	 * @description: 选择模型
	 * @date: 2026-12-10
	 * @author wuwenqiang
	 */
	const onCheckModel = (index: string | number) => {
		activeModelIndex.value = index as number;
	}

	/**
	 * @description: 返回上一页
	 * @date: 2026-12-10
	 * @author wuwenqiang
	 */
	const useBack = () => {
		uni.navigateBack();
	}

	/**
	 * @description: 插入一首歌曲
	 * @date: 2024-01-30 22:24
	 * @author wuwenqiang
	 */
	const usePlayMusic = (musicModel:MusicType,index:number)=>{
		store.setClassifyMusic(searchMusicList, musicModel, index, "搜索");
		store.setMusic(musicModel);
		uni.navigateTo({url: `../pages/MusicPlayerPage`});
	}

	/**
	 * @description: 搜索
	 * @date: 2024-01-30 22:24
	 * @author wuwenqiang
	 */
	const useSearch = () => {
		pageNum.value = 1;
		if (!keyword.value) {
			keyword.value = placeholder.value;
		}
		if (loading.value) return;
		uni.showLoading();
		searching.value = loading.value = true;
		const index = searchRecordList.findIndex(item => item === keyword.value);
		if (index !== -1) {
			searchRecordList.splice(index, 1);
		}
		searchRecordList.unshift(keyword.value);
		uni.setStorage({ key: MUSIC_SEARCH_STORAGE_KEY, data: searchRecordList.join(",") })
		searchMusicService(keyword.value, pageNum.value, pageSize.value, searchMode.value, modelList[activeModelIndex.value]?.id || '').then(res => {
			searchMusicList.splice(0, searchMusicList.length, ...res.data);
			total.value = res.total;
		}).finally(() => {
			uni.hideLoading();
			loading.value = false
		})
	}

	/**
	 * @description: 清除搜索
	 * @date: 2024-07-08 23:08
	 * @author wuwenqiang
	 */
	const useClear = () => {
		if (loading.value) return;
		searching.value = false;
		keyword.value = '';
	}

	/**
	 * @description: 点击历史搜索记录进行搜索
	 * @date: 2024-01-30 22:24
	 * @author wuwenqiang
	 */
	const useLabelSearch = (item : string) => {
		keyword.value = item;
		useSearch();
	}

	const onScrolltolower = ()=>{
		if (loading.value) return;
		if (total.value > PAGE_SIZE * pageNum.value) {
			pageNum.value++;
			uni.showLoading();
			searchMusicService(keyword.value, pageNum.value, pageSize.value, searchMode.value, modelList[activeModelIndex.value]?.id || '').then(res => {
				searchMusicList.push(...res.data);
			}).finally(() => {
				uni.hideLoading();
				loading.value = false;
			})
		}
	}
</script>

<style lang="less" scoped>
	@import '../theme/color.less';
	@import '../theme/size.less';
	@import '../theme/style.less';

	.page-header {
		padding: @md-padding;
		display: flex;
		justify-content: space-between;
		align-items: center;
		background: @white-color;

		.icon-back{
			width: @sm-icon-size;
			height: @sm-icon-size;
			opacity: 0.2;
		}

		.mode-wrapper {
			display: flex;
			flex-direction: row;
			align-items: center;
			flex:1;

			.mode-item {
				display: flex;
				flex-direction: row;
				align-items: center;
				flex: 1;

				&.mode-item-title {
					justify-content: flex-end;
				}

				&.mode-item-model {
					justify-content: flex-start;
				}

				.mode-text {
					font-size: @font-size-normal;
					color: #333;
				}

				.model-name {
					font-size: @font-size-normal;
					color: @sub-title-color;
					text-overflow: ellipsis;
					white-space: nowrap;
					overflow: hidden;
				}

				.icon-down {
					width: @mini-icon-size;
					height: @mini-icon-size;
					margin-left: @small-margin;
					opacity: 0.2;
				}

				.icon-arrow {
					width: @sm-icon-size;
					height: @sm-icon-size;
					margin-left: @small-margin;
					opacity: 0.6;
					transform: rotate(90deg);
				}
			}

			.mode-separator {
				margin: 0 @small-margin;
				color: @sub-title-color;
			}
		}
	}

	.page-wrapper {
		height: 100%;
		display: flex;
		overflow: hidden;
		flex-direction: column;
		background-color: @page-background-color;
		box-sizing: border-box;
		.page-body{
			height: 0;
			flex: 1;
			padding: 0 @md-padding;
			display: flex;
			flex-direction: column;
			.module-block-row {
				.search-input-wrapper {
					flex: 1;
					background-color: @page-background-color;
					height: @input-height;
					border-radius: @input-height;
					padding-left: @md-padding;
					padding-right: @md-padding;
					display: flex;
					flex-direction: row;
					align-items: center;

					.search-input {
						flex: 1;
					}

					.icon-clear {
						width: @sm-icon-size;
						height: @sm-icon-size;
					}
				}

				.search-btn {
					display: inline-block;
					background-color: @line-color;
					height: @input-height;
					color: @white-color;
					display: flex;
					justify-content: center;
					align-items: center;
					width: 20%;
					margin-left: @md-padding;
					border-radius: @input-height;
				}
			}
			.module-block-last{
				margin-top: 0;
			}
			.record-list {
				display: flex;
				flex-wrap: wrap;

				.record-item {
					margin-top: @md-padding;
					margin-right: @md-padding;
					height: @input-height;
					background-color: @page-background-color;
					display: flex;
					justify-content: center;
					align-items: center;
					padding: 0 @btn-padding;
					border-radius: @input-height;
				}

				.no-data {
					display: flex;
					width: 100%;
					height: @big-avater;
					justify-content: center;
					align-items: center;
				}
			}

			.scroll-list {
				flex: 1;
				box-sizing: border-box;
				height: 0;
				margin-top: @md-padding;
				.footer {
					width: 100%;
					padding: @md-padding;
					text-align: center;
					display: inline-block;
				}
				.scroll-view-item {
					display: flex;
					margin-top: @md-padding;
					padding-bottom: @md-padding;
					border-bottom: 1rpx solid @search-input-color;
					align-items: center;

					&:first-child {
						margin-top: 0;
					}

					&:last-child {
						border-bottom: none;
					}

					.song-cover {
						margin-right: @md-padding;
					}

					.name-wrapper {
						display: flex;
						flex-direction: column;
						gap: @small-margin;
						flex: 1;
						width: 0;

						.song-name {
							text-overflow: ellipsis;
							white-space: nowrap;
							overflow: hidden;
						}

						.author-name {
							color: @sub-title-color;
						}
					}

					.icon-play {
						margin-left: @md-padding;
						width: @sm-icon-size;
						height: @sm-icon-size;
					}
				}
			}
		}
		
	}
</style>
