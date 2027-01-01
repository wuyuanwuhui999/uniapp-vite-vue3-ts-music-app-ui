import { defineStore } from 'pinia'
import type {UserDataType} from '../types/index';
import type {MusicType,MusicRecordType} from '../types/index';
import { HOST, MUSIC_STORAGE_KEY, MUSIC_LIST_STORAGE_KEY, LOOP_STORAGE_KEY,MUSIC_CLASSIFY_NAME_STORAGE_KEY} from '../common/constant';
import {LoopModeEnum} from '../common/enum';
import {insertMusicRecordService,getMusicDetailService,updateMusicRecordPlayDurationService} from '../service';
export const useStore = defineStore("myStore", {
    state:() => {
        return {
			userData:{} as UserDataType,
			token: '',
			platform:'',// 平台
			device:'',
			version:'',
			musicItem: {} as MusicType,
			audio: uni.createInnerAudioContext(),
			isPlaying: false,
			playMusicList: [] as  Array<MusicType>,// 已播放的歌曲
			musicList: [] as Array<MusicType>,// 所有歌曲
			unPlayMusicList:[] as Array<MusicType>,// 未播放歌曲
			classifyName: '' as string,// 播放的类型
			playIndex: -1 as number,// 播放的下标
			total: 0,
			loop: LoopModeEnum.ORDER,// 默认顺序播放
			shareMusicItem: null,// 分享的音乐
			recordId: 0 as number// 当前播放记录id（insertMusicRecord 返回的 data.id，播放结束/切歌/退出App时上报时长用）
		}
    },
    actions: {
		setUserData(userData:UserDataType){
			this.userData = userData;
		},

		setDeviceInfo(deviceInfo:any){
			this.platform = deviceInfo.platform;
			this.device = deviceInfo.deviceModel;
			this.version = deviceInfo.osVersion;
		},

		setToken(token:string){
			this.token = token
		},

		/**
		 * @description: 播放音乐
		 * @date: 2024-05-08 21:51
		 * @author wuwenqiang
		 */
		setMusic(musicItem:MusicType,isPlaying:boolean = true){
			this.reportPlayDuration();// 切歌前先上报上一首歌的播放时长
			// 先同步设置歌曲基础信息（封面/歌名立即显示）
			this.musicItem = musicItem;
			this.isPlaying = isPlaying;
			this.removePlayMusic();
			uni.setStorage({key:MUSIC_STORAGE_KEY,data:JSON.stringify(musicItem)});
			// 列表接口已不再下发 localPlayUrl/playUrl，播放地址统一走 getMusicDetail 异步获取
			this.loadPlayUrlAndPlay(musicItem, isPlaying).then((success) => {
				// duration 为空或无地址：跳过这首歌曲（仅真正需要播放时才自动切下一首）
				if (!success && isPlaying) this.playNext();
			});
		},

		/**
		 * @description: 异步获取歌曲真实播放地址和总时长，设置 audio.src 并播放
		 *              列表接口已不再下发 localPlayUrl/playUrl，播放地址统一走 getMusicDetail
		 * @param {MusicType} musicItem 歌曲对象（详情字段会合并回该对象）
		 * @param {boolean} isPlaying 是否立即播放
		 * @return {Promise<boolean>} 是否成功（duration 为空或无地址返回 false，由调用方决定跳过）
		 * @date: 2026-12-10
		 * @author wuwenqiang
		 */
		async loadPlayUrlAndPlay(musicItem:MusicType, isPlaying:boolean):Promise<boolean>{
			try {
				const res = await getMusicDetailService(musicItem.id);
				const detail = res.data;
				// duration 为空：跳过这首歌曲
				if (!detail || !detail.duration) {
					return false;
				}
				// localPlayUrl 为空表示会员歌曲且当前用户非会员，使用试听地址 localPreviewUrl
				// TODO(遗留问题)：会员/试听逻辑后续再完善
				const playUrl = detail.localPlayUrl || detail.localPreviewUrl;
				if (!playUrl) {
					return false;
				}
				// 合并详情字段到歌曲对象（localPlayUrl/duration/isPreview/needVip/isVip/isPurchased/price/localPreviewUrl）
				musicItem.localPlayUrl = detail.localPlayUrl;
				musicItem.playUrl = detail.playUrl;
				musicItem.duration = detail.duration;
				musicItem.isPreview = detail.isPreview ?? !detail.localPlayUrl;
				musicItem.needVip = detail.needVip;
				musicItem.isVip = detail.isVip;
				musicItem.isPurchased = detail.isPurchased;
				musicItem.price = detail.price;
				musicItem.localPreviewUrl = detail.localPreviewUrl;
				this.audio.src = encodeURI(HOST + playUrl);
				if (isPlaying) {
					this.audio.play();
					this.isPlaying = true;
					this.insertMusicRecord();
				}
				return true;
			} catch (e) {
				console.error('获取歌曲详情失败:', e);
				return false;
			}
		},

		/**
		 * @description: 播放下一首（顺序 / 随机），用于 duration 为空时跳过当前歌曲
		 * @date: 2026-12-10
		 * @author wuwenqiang
		 */
		playNext(){
			if (this.loop === LoopModeEnum.RANDOM) {
				// 随机下一首
				if (this.unPlayMusicList.length === 0) return;
				const randomIndex = Math.floor(Math.random() * this.unPlayMusicList.length);
				this.setMusic(this.unPlayMusicList[randomIndex]);
				return;
			}
			// 顺序下一首：基于当前歌曲在列表中的位置
			const currentIndex = this.musicList.findIndex(item => item.id === this.musicItem.id);
			let playIndex = currentIndex >= 0 ? currentIndex + 1 : 0;
			if (playIndex >= this.musicList.length) {
				this.resetplayMusicList();
				playIndex = 0;
			}
			this.setMusicPlayIndex(playIndex);
		},

		/**
		 * @description: 上报当前歌曲的播放记录
		 * @date: 2026-11-20 22:00
		 * @author wuwenqiang
		 */
		insertMusicRecord(){
			const musicRecord:MusicRecordType = {
				musicId:this.musicItem.id,
				platform:this.platform,
				version:this.version,
				device:this.device
			}
			// categoryId 非必传：从分类列表点进来播放的音乐才有，有就传
			if (this.musicItem.categoryId) {
				musicRecord.categoryId = this.musicItem.categoryId;
			}
			insertMusicRecordService(musicRecord).then((res) => {
				// 保存记录 id，播放结束/切歌/退出 App 时上报播放时长用
				this.recordId = res.data?.id || 0;
			});
		},

		/**
		 * @description: 上报当前歌曲的播放时长（播放完成/切歌/退出App时调用）
		 *              用 insertMusicRecord 返回的 data.id 作为 recordId
		 * @date: 2026-12-24
		 * @author wuwenqiang
		 */
		reportPlayDuration(){
			const recordId = this.recordId;
			if (!recordId) return;
			const playDuration = Math.floor(this.audio.currentTime || 0);
			this.recordId = 0;// 重置，避免重复上报
			if (playDuration > 0) {
				updateMusicRecordPlayDurationService(recordId, playDuration);
			}
		},

		
		/**
		 * @description: 
		 * @date: 2024-05-08 21:51
		 * @author wuwenqiang
		 */
		setClassifyMusic(musicList:Array<MusicType>,musicItem:MusicType,index:number,classifyName:string){
			this.reportPlayDuration();// 切歌前先上报上一首歌的播放时长
			this.musicItem = musicList[index];
			this.musicList = musicList;
			this.classifyName = classifyName;
			this.playMusicList = [];
			this.unPlayMusicList =  [...musicList];
			this.playIndex = index;
			this.isPlaying = true;
			uni.setStorage({key:MUSIC_STORAGE_KEY,data:JSON.stringify(musicItem)});
			uni.setStorage({key:MUSIC_LIST_STORAGE_KEY,data:JSON.stringify(musicList)});
			uni.setStorage({key:MUSIC_CLASSIFY_NAME_STORAGE_KEY,data:JSON.stringify(classifyName)});
			// 列表接口已不再下发 localPlayUrl/playUrl，播放地址统一走 getMusicDetail 异步获取
			this.loadPlayUrlAndPlay(musicList[index], true).then((success) => {
				if (!success) this.playNext(); // duration 为空或无地址：跳过
			});
		},


		/**
		 * @description: 设置播放的歌曲列表
		 * @date: 2024-06-12 23:38
		 * @author wuwenqiang
		 */
		setMusicList(musicList:Array<MusicType>){
			this.musicList = musicList;
			this.unPlayMusicList = [...musicList];
			uni.setStorage({key:MUSIC_LIST_STORAGE_KEY,data:JSON.stringify(musicList)});
			this.playIndex = this.musicList.findIndex(item => item.id === this.musicItem.id);
			this.removePlayMusic()
		},

		resetplayMusicList(){
			this.unPlayMusicList = [...this.musicList];
		},

		/**
		 * @description: 从待播放歌曲中移除一首歌
		 * @date: 2024-06-12 23:38
		 * @author wuwenqiang
		 */
		removePlayMusic(){
			const index = this.unPlayMusicList.findIndex(item => item.id === this.musicItem.id);
			if(index !== -1)this.unPlayMusicList.splice(index,1);
		},

		/**
		 * @description: 随机切换上一首
		 * @date: 2024-06-12 23:38
		 * @author wuwenqiang
		 */
		randomTabPrev(){
			let musicItem:MusicType = this.playMusicList[this.playMusicList.length - 1];
			if(musicItem){
				this.playMusicList.pop()
			}else{
				musicItem = this.musicList[this.musicList.length - 1];
			}
			this.setMusic(musicItem,true);
		},

		/**
		 * @description: 播放或者暂停音乐
		 * @date: 2024-05-12 11:45
		 * @author wuwenqiang
		 */
		usePlay(isPlaying:boolean){
			this.isPlaying = isPlaying;
			this.audio[this.isPlaying ? 'play' : 'pause']()
		},

		/**
		 * @description: 切换歌曲
		 * @date: 2024-05-12 11:45
		 * @author wuwenqiang
		 */
		setMusicPlayIndex(playIndex:number){
			this.playIndex = playIndex;
			if(this.musicList[playIndex])this.setMusic(this.musicList[playIndex]);
		},

		/**
		 * @description: 切换歌曲
		 * @date: 2024-05-17 23:09
		 * @author wuwenqiang
		 */
		setLoop(loop:LoopModeEnum){
			uni.setStorage({key:LOOP_STORAGE_KEY,data:loop});
			this.loop = loop;
		},

		setShareMusicItem(musicItem:MusicType | null){
			this.shareMusicItem = musicItem
		}
    }
})
