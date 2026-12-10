<template>
	<view class="page-wrapper">
		<view class="page-header">
			<AvaterComponent size="small"/>
			<text class="my-favorite" @click="onSwitchModel">当前接入模型：{{ chatModelList[activeModelIndex]?.modelName }}</text>
			<view class="menu-wrapper">
				<image class="icon-small icon-record" @click="onShowMenu" :src="icon_menu"/>
				<template v-if="showMenu">
					<view class="menu-box" >
						<view class="menu-arrow"></view>
						<view class="menu-list">
							<view class="menu-item" @click="onShowHistory">会话记录</view>
							<view class="menu-line"></view>
							<view class="menu-item" @click="onSwitchModel">切换模型</view>
						</view>
					</view>
					<view class="menu-mask" @click="onHideMenu"></view>
				</template>
			</view>
			
		</view>
		<view class="page-body">
			<scroll-view class="scroll-view" scroll-y :show-scrollbar="false" :scroll-top="scrollTop" @scroll="onScroll">
				<view class="chat-list">
					<template v-for="item,index in chatList" :key="'chat'+index">
						<view class="chat-wrapper">
							<template v-if="item.position === PositionEnum.LEFT && (item.thinkContent || item.responseContent)">
								<image :src="icon_ai" class="icon-middle"/>
								<view class="chat-text-wrapper">
									<view class="chat-text chat-prompt">
										<view class="icon-angle icon-angle-left"></view>
											<view class="think-text" v-if="item.thinkContent">
												<text>
													{{ item.thinkContent.replace(/^(<think>)[\s\s\n]?|(<\/think>[\s\S\n]?)$/gi,"") }}
												</text>
											</view>
										
											<!-- 正式回答黑色区块 -->
											 <view class="response-box">
												<!-- 正文按片段渲染：普通内容交给 mp-html，<music></music> 里的歌曲列表渲染成音乐列表卡片 -->
												<template v-for="(segment, segmentIndex) in parseContent(item.responseContent)" :key="'segment' + segmentIndex">
													<MusicListCardComponent v-if="segment.type === 'music'" :music-list="segment.musicList" />
													<mp-html v-else :content="marked.parse(segment.content)"></mp-html>
												</template>
											 </view>

									</view>
								</view>		
								<image v-if="item.type === 'system'" @click="onEditPrompt" :src="icon_edit" class="icon-small"/>
							</template>
							<template v-else-if="item.text">
								<view class="chat-prompt-wrapper">
									<view class="chat-prompt">
										<view class="icon-angle icon-angle-right"></view>
										<text>{{ item.text }}</text>
									</view>
								</view>
								<AvaterComponent/>
							</template>
						</view>
					</template>
					<view class="chat-wrapper" v-if="thinking">
						<image :src="icon_ai" class="icon-middle"/>
						<view class="chat-text-wrapper">
							<view class="chat-text chat-prompt">
								<view class="icon-angle icon-angle-left"></view>
								<view  class="think-text">
									<text>正在思考中</text>
								</view>
							</view>
						</view>	
					</view>
				</view>
			</scroll-view>
		</view>
		<scroll-view scroll-x class="scroll-container">
			<view class="type-wrapper">
				<text class="type-item" :class="{'type-item-active': showThink}" @click="onSwitchThink()">深度思考</text>
				<view class="type-item type-item-language" @click="onSwitchLang()"><text>{{ language }}</text><image class="icon-small" :src="icon_switch"/></view>
			</view>
		</scroll-view>
		
		<view class="input-wrapper">
			<image :src="icon_chat" class="icon-middle icon_send" @click="onCreateNewChat"/>
			<input class="chat-input" placeholder="有问题，尽管问" v-model="inputValue">
			<view class="icon-wrapper">
				<image v-show="isCompleted" :src="icon_send" class="icon-middle icon_send" @click="onSend"></image>
				<view class="icon-sending" v-show="!isCompleted"></view>
			</view>
		</view>
		<view class="side-wrapper" v-show="showHistory">
			<scroll-view class="pop-scroll-view side-scroll-view" scroll-y :show-scrollbar="false" @scrolltolower="onScrolltolower">
				<view class="history-list">
					<view class="chat-item" :key="items.timeAgo" v-for="items in chatHistoryData">
						<text class="chat-time">{{ items.timeAgo }}</text>
						<text class="chat-content" @click="onChat(item)" :key="'chat-content'+index" v-for="item,index in items.list">{{ item[0].prompt }}</text>
					</view>
				</view>
			</scroll-view>
			<view class="side-mask" @click="onClose"></view>
		</view>
		<OptionsDialog ref="modelOptionsDialog" @onCheck= "onCheckModel" :options="chatModelOption"/>
	</view>
</template>

<script setup lang="ts">
	import { marked } from 'marked';
	import mpHtml from "mp-html/dist/uni-app/components/mp-html/mp-html";
	import 'highlight.js/styles/github.css';
	import "highlight.js/styles/paraiso-light.css";
    import { reactive, ref, onBeforeUnmount,defineAsyncComponent } from 'vue';
	import icon_send from '../../static/icon_send.png';
	import icon_menu from '../../static/icon_menu.png';
	import icon_ai from '../../static/icon_ai.png';
	import icon_chat from '../../static/icon_chat.png';
	import icon_switch from '../../static/icon_switch.png';
	import icon_edit from "../../static/icon_edit.png";
	import AvaterComponent from '../components/AvaterComponent.vue';
	import MusicListCardComponent from '../components/MusicListCardComponent.vue';
    import type {
      OptionType,
      ChatHistoryType,
      ChatType,
      ChatStructure,
      ChatModelType,
      GroupedByChatIdType,
      FileType,
      PayloadInterface,
      ChatContentSegmentType,
    } from '../types';
    import { PositionEnum } from '../enum';
	import { formatTimeAgo, generateSecureID, parseChatContent } from "../utils/util";
    import {HOST, PAGE_SIZE, COMPANY_ID} from '../common/constant';
	import api from '@/api';
    import {
      getChatHistoryService,
      getModelListService,
    } from "../service";
	import { useStore } from "../stores/useStore";
	import PopupComponent from "../components/PopupComponent.vue";
	import {LanguageEnum} from '../enum/index';

	const OptionsDialog = defineAsyncComponent(()=>import('../components/OptionsDialog.vue'))

	// 响应式状态
	let requestTask: UniApp.RequestTask | null = null; // HTTP 流式请求实例
	const isCompleted = ref<boolean>(true);
	const chatHistoryData = reactive<Array<ChatStructure>>([]);
	const pageNum = ref<number>(1);
	const showHistory = ref<boolean>(false);
	const total = ref<number>(0);
	let chatId:string = "";
	const inputValue = ref<string>("");
	const store = useStore();
	const scrollTop = ref<number>(0);
	const activeModelIndex = ref<number>(0);
	const showMenu = ref<boolean>(false);
	const showThink = ref<boolean>(false);// 是否深度思考
	const thinking = ref<boolean>(false);
	const dialogText = ref<string>("");// 弹窗的内容
	const chatList = reactive<Array<ChatType>>([
		{
			responseContent:"你好，我是智能助手小吴同学，请问有什么可以帮助您？",
			position: PositionEnum.LEFT,
		}
	]);
	const chatModelList = reactive<Array<ChatModelType>>([]);
	const chatModelOption = reactive<Array<OptionType>>([]);
	const modelOptionsDialog = ref<null | InstanceType<typeof OptionsDialog>>(null);
	const type = ref<string>("");
	const language = ref<LanguageEnum>(LanguageEnum.zh);
	const directoryId = ref<string>("default");
	const mDirectoryId = ref<string>("default");// 待确定选择的文件夹
	const showDirDialog = ref<boolean>(false);// 实现上传文档的目录
	const showCreateDialog = ref<boolean>(false);// 创建文件夹弹窗
	const directoryName = ref<string>("");// 文件夹名称
	const showCheckDocument = ref<boolean>(false);

	// 支持的MIME类型映射
    const supportedMimeTypes = {
      'txt': 'text/plain',
      'pdf': 'application/pdf'
    }

	
    /**
	 * @author: wuwenqiang
	 * @description: 获取模型列表
	 * @date: 2025-06-02 21:45
	 */
	getModelListService(COMPANY_ID).then((res)=>{
		chatModelList.push(...res.data);
		res.data.forEach((item,index)=>chatModelOption.push({value:index,text:item.modelName}));
    	activeModelIndex.value = 0;
	});

    /**
	 * @author: wuwenqiang
	 * @description: 发送
	 * @date: 2025-05-10 22:13
	 */
	const onSend = async() => {
		if(inputValue.value.trim()){
			chatList.push({
				text:inputValue.value.trim(),
				position:PositionEnum.RIGHT
			});
			if(!chatId)chatId = generateSecureID();
			const item:ChatType = {
				text:"",
				position:PositionEnum.LEFT,
				thinkContent:"",
				responseContent:"",
				start:false
			}
			chatList.push(item);
			const payload:PayloadInterface = {
				modelId: chatModelList[activeModelIndex.value].id,
				chatId, // 替换为实际聊天ID
				prompt: inputValue.value.trim(),
				showThink:showThink.value,
				tenant_id: "music",
			};
			console.log(payload)
			inputValue.value = "";
			isCompleted.value = false;
			thinking.value = true;
			sendChatMessage(payload);
		}
	}

	/**
	 * @description: 返回按钮
	 * @date: 2024-05-10 22:10
	 * @author wuwenqiang
	 */
     const useBack = ()=>{
		uni.navigateBack()
	}

	/**
	 * @description: 加载历史记录
	 * @date: 2024-05-10 22:10
	 * @author wuwenqiang
	 */
	const useChatHistory = () => {
		chatHistoryData.length = 0;
		getChatHistoryService(pageNum.value,PAGE_SIZE).then((res) => {
			total.value = res.total;
			const chatIdGroud:GroupedByChatIdType = {};
			res.data.forEach((item)=>{
				item.timeAgo = formatTimeAgo(item.createTime);
				if(!chatIdGroud[item.chatId]){
					chatIdGroud[item.chatId] = [];
				}
				chatIdGroud[item.chatId].push(item)
			});
			for(let key in chatIdGroud){
				chatIdGroud[key].reverse();
				const timeAgo:string = chatIdGroud[key][0].timeAgo;
				let items = chatHistoryData.find((item)=>item.timeAgo === timeAgo);
				if(!items){
					items = {
						timeAgo,
						list:[]
					}
					chatHistoryData.push(items)
				}
				items?.list.unshift(chatIdGroud[key])
			}
		});
	}

	/**
	 * @description: 展示历史记录
	 * @date: 2025-05-18 12:29
	 * @author wuwenqiang
	 */
	const onShowHistory = ()=>{
		showHistory.value = true;
		showMenu.value = false;
		pageNum.value = 1;
		useChatHistory();
	}

	/**
	 * @description: 展示菜单
	 * @date: 2025-06-21 12:56
	 * @author wuwenqiang
	 */
	const onShowMenu = () =>{
		showMenu.value = true;
	}

	/**
	 * @description: 展示菜单
	 * @date: 2025-06-21 12:56
	 * @author wuwenqiang
	 */
	const onHideMenu = () =>{
		showMenu.value = false;
	}

	/**
	 * @description: 关闭会话记录抽屉（点击遮罩时触发）
	 * @date: 2026-09-30 21:10
	 * @author wuwenqiang
	 */
	const onClose = () =>{
		showHistory.value = false;
	}

	/**
	 * @description: 滚动加载历史记录
	 * @date: 2024-05-18 12:29
	 * @author wuwenqiang
	 */
	const onScrolltolower = ()=>{
		if(total.value > pageNum.value * PAGE_SIZE){
			useChatHistory();
		}
	}

	/**
	 * @description: 滚动加载历史记录
	 * @date: 2024-05-18 12:29
	 * @author wuwenqiang
	 */
	const onChat = (chatHistoryList:Array<ChatHistoryType>)=>{
		chatList.length = 0;
		showHistory.value = false;
		chatId = chatHistoryList[0].chatId;
		chatHistoryList.forEach((item)=>{
			chatList.push({
				text:item.prompt,
				position:PositionEnum.RIGHT,
			});
			chatList.push({
				text:"",
				start:true,
				position:PositionEnum.LEFT,
				thinkContent: item.thinkContent,
				responseContent: item.responseContent
			});
		})
	}	

	// ==================== HTTP 流式对话（替代原 WebSocket 方案） ====================

	/**
	 * @description: UTF-8 流式解码器
	 *              onChunkReceived 拿到的 ArrayBuffer 可能把多字节字符（中文）从中间截断，
	 *              这里把末尾不完整的字节缓存起来，等下一块补齐后再解码
	 * @date: 2026-12-10
	 * @author wuwenqiang
	 */
	const createUtf8StreamDecoder = () => {
		let pending = new Uint8Array(0);

		const utf8CharLen = (b: number): number => {
			if ((b & 0x80) === 0) return 1;
			if ((b & 0xe0) === 0xc0) return 2;
			if ((b & 0xf0) === 0xe0) return 3;
			if ((b & 0xf8) === 0xf0) return 4;
			return 1;
		};

		const bytesToStr = (bytes: Uint8Array): string => {
			// 真正的 UTF-8 解码：把多字节序列组合成 Unicode 码点（fromCharCode 只能处理单字节/Latin-1，中文会乱码）
			let result = '';
			let i = 0;
			while (i < bytes.length) {
				const b = bytes[i];
				let codePoint: number;
				let len: number;
				if (b < 0x80) {
					codePoint = b;
					len = 1;
				} else if ((b & 0xe0) === 0xc0) {
					codePoint = ((b & 0x1f) << 6) | (bytes[i + 1] & 0x3f);
					len = 2;
				} else if ((b & 0xf0) === 0xe0) {
					codePoint = ((b & 0x0f) << 12) | ((bytes[i + 1] & 0x3f) << 6) | (bytes[i + 2] & 0x3f);
					len = 3;
				} else if ((b & 0xf8) === 0xf0) {
					codePoint = ((b & 0x07) << 18) | ((bytes[i + 1] & 0x3f) << 12) | ((bytes[i + 2] & 0x3f) << 6) | (bytes[i + 3] & 0x3f);
					len = 4;
				} else {
					codePoint = 0xfffd; // 无效字节，用替换字符
					len = 1;
				}
				result += String.fromCodePoint(codePoint);
				i += len;
			}
			return result;
		};

		const decode = (chunk: ArrayBuffer): string => {
			const incoming = new Uint8Array(chunk);
			const merged = new Uint8Array(pending.length + incoming.length);
			merged.set(pending, 0);
			merged.set(incoming, pending.length);

			// 末尾最多回退 3 个字节，判断是否截断了多字节 UTF-8 字符
			let end = merged.length;
			let i = 1;
			while (i <= 3 && i <= end) {
				const b = merged[end - i];
				if ((b & 0xc0) === 0x80) {
					i++; // continuation 字节，继续往前看
					continue;
				}
				if (utf8CharLen(b) > i) end = end - i; // 起始字节需要的字节数不足，字符被截断
				break;
			}

			const complete = merged.subarray(0, end);
			pending = merged.slice(end);
			return bytesToStr(complete);
		};

		return { decode };
	};

	/**
	 * @description: 发送 HTTP 流式对话请求（POST /service/agent/chat）
	 * @date: 2026-12-10
	 * @author wuwenqiang
	 */
	const sendChatMessage = (payload: PayloadInterface) => {
		const decoder = createUtf8StreamDecoder();
		let chunkReceived = false;

		// 把一段文本追加到当前 AI 气泡（按 <think> 标签拆分思考/正文）
		const appendContent = (text: string) => {
			if (!text) return;
			const target = chatList[chatList.length - 1];
			target.start = true;
			// 匹配所有形式的 `<think>` 标签（包括属性和自闭合）
			const regex = /<think>([\s\S]*?)<\/think>/gi;
			if (!showThink.value || regex.test(target.thinkContent || "")) {
				target.responseContent += text;
			} else {
				target.thinkContent += text;
			}
			scrollTop.value += 10;
		};

		// 处理一段 chunk 文本：过滤结尾的 [completed] 结束标记后追加
		const handleChunkText = (text: string) => {
			if (!text) return;
			if (text.includes('[completed]')) {
				text = text.replace('[completed]', '');
				isCompleted.value = true;
				thinking.value = false;
			}
			appendContent(text);
		};

		requestTask = uni.request({
			url: `${HOST}${api.chat}`,
			method: 'POST',
			header: {
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${store.token}`,
			},
			data: payload,
			enableChunked: true,
			success: (res) => {
				// H5 等不支持 onChunkReceived 的平台：一次性拿到完整文本
				if (!chunkReceived) {
					let fullText = '';
					if (typeof res.data === 'string') {
						fullText = res.data;
					} else if (res.data instanceof ArrayBuffer) {
						fullText = decoder.decode(res.data);
					}
					fullText = fullText.replace(/\[completed\]\s*$/, '');
					appendContent(fullText);
				}
				thinking.value = false;
				isCompleted.value = true;
			},
			fail: (err) => {
				console.error('流式请求失败:', err);
				thinking.value = false;
				isCompleted.value = true;
				uni.showToast({
					duration: 2000,
					position: 'center',
					icon: 'none',
					title: '发送消息失败：' + (err.errMsg || err.toString())
				});
			}
		});

		// 监听分块数据（App / 微信小程序支持；H5 走 success 一次性返回）
		// 注意：@dcloudio/types 的 RequestTask 类型未声明 onChunkReceived，这里用 as any 兼容
		(requestTask as any).onChunkReceived((res: any) => {
			chunkReceived = true;
			thinking.value = false;
			handleChunkText(decoder.decode(res.data as ArrayBuffer));
		});
	};

	/**	
	 * @description: 创建新会话
	 * @date: 2025-06-21 12:19
	 * @author wuwenqiang
	 */	
	const onCreateNewChat = () => {
		chatList.length = 0;
		chatId = "";
		chatList.push({
			responseContent:"你好，我是智能音乐助手小吴同学，请问有什么可以帮助您？",
			position: PositionEnum.LEFT
		});
	}


	const onScroll = (event : Event)=>{
		scrollTop.value = event.detail.scrollTop
	}

	// 在组件卸载前中止进行中的流式请求
    onBeforeUnmount(() => {
     	requestTask?.abort();
    });
	/**	
	 * @description: 选择文档
	 * @date: 2025-06-21 18:47
	 * @author wuwenqiang
	 */
	const onCheckType = (checkType:string)=>{
		type.value = type.value === checkType ? "" : checkType;
	}

	/**	
	 * @description: 是否开启深度思考
	 * @date: 2025-06-21 18:47
	 * @author wuwenqiang
	 */
	const onSwitchThink = () => {
		showThink.value = !showThink.value;
	}

	/**	
	 * @description: 切换类型
	 * @date: 2025-07-05 18:47
	 * @author wuwenqiang
	 */
	const onSwitchModel = ()=>{
		modelOptionsDialog.value?.$refs.popup.open('top');
		showMenu.value = false;
	}

	/**	
	 * @description: 选择模型
	 * @date: 2025-07-05 18:47
	 * @author wuwenqiang
	 */
	const onCheckModel = (index:number) => {
    	activeModelIndex.value = index
	}

	const onSwitchLang = ()=>{
		language.value = language.value === LanguageEnum.zh ? LanguageEnum.en : LanguageEnum.zh
	}

	/**
	 * @description: 拆分正文：把 <music></music> 里的歌曲列表拆成音乐列表卡片，其他内容还是富文本
	 * @param {string} content 大模型返回的正文
	 * @return {Array<ChatContentSegmentType>} 拆分后的片段数组
	 * @date: 2026-09-30 22:00
	 * @author wuwenqiang
	 */
	const parseContent = (content:string):Array<ChatContentSegmentType> => parseChatContent(content, isCompleted.value)
</script>

<style lang="less" scoped>
	@import '../theme/color.less';
	@import '../theme/size.less';
	@import '../theme/style.less';
	.page-wrapper{
		position: relative;
		.page-header {
			padding: @md-padding;
			display: flex;
			justify-content: space-between;
			background: @white-color;
			align-items: center;
			.icon-back{
				width: @sm-icon-size;
				height: @sm-icon-size;
				opacity: 0.2;
			}
			.icon-record{
				opacity: 0.5;
			}
			.menu-wrapper{
				width: @sm-icon-size;
				height: @sm-icon-size;
				position: relative;
				.menu-box{
					position: absolute;
					z-index: 2;
					width: @popup-menu-width;
					background-color: @pop-background-color;
					right: -@arrow-size;
					top: calc(@sm-icon-size + @arrow-size);
					border-radius: @md-border-radius;
					.menu-arrow{
						position: absolute;
						width: 0;
						height: 0;
						top: @arrow-size;
						border-top: @arrow-size solid transparent;   
						border-bottom: @arrow-size solid @pop-background-color; 
						border-right:@arrow-size solid transparent;;
						border-left:@arrow-size solid transparent;
						z-index: 1;
						right: calc(@arrow-size * 2);
						top: calc(@arrow-size * -2);
					}
					.menu-list{
						padding: @md-padding;
						display: flex;
						flex-direction: column;
						color:@white-background-color;
						gap:@md-padding;
						.menu-line{
							height: 1rpx;
							background-color: @pop-line-color;
						}
						.menu-item{

						}
					}
				}
				.menu-mask{
					width: 100vw;
					height: 100vh;
					z-index: 1;
					left: 0;
					top:0;
					position: fixed;
					background-color: transparent;
				}
			}
		}
		.page-body{
			flex: 1;
			height: 0;
			.scroll-view{
				height: 100%;
				.chat-list{
					display: flex;
					flex-direction: column;
					gap: @md-padding;
					padding: @md-padding;
					.chat-wrapper{
						display: flex;
						gap:@md-padding;	
						.chat-prompt-wrapper{
							flex: 1;
							display: flex;
							justify-content: flex-end;
							.chat-prompt{
								max-width: 100%;
								background-color: @white-color;
								padding: @md-padding;
								border-radius: @btn-border-radius;
								position: relative;
							}
						}
						.chat-text-wrapper{
							flex: 1;
							display: flex;
							.chat-text{
								max-width: 100%;
								background-color: @white-color;
								padding: @md-padding;
								border-radius: @btn-border-radius;
								position: relative;
								
								.think-text{
									color:@sub-title-color;
								}
							.response-box{
								display: flex;
								flex-direction: column;
								gap: @md-padding;// 富文本和音乐列表卡片之间的间距
							}
						}
						}
						
						.icon-angle{
							position: absolute;
							width: 0;
							height: 0;
							top: 15rpx;
							border-top: 15rpx solid transparent;   
							border-bottom: 15rpx solid transparent; 
							&.icon-angle-left{
								left: -15rpx;
								border-right: 15rpx solid @white-color;
							}
							&.icon-angle-right{
								right: -15rpx;
								border-left: 15rpx solid @white-color;
							}
						}
					}
				}
			}
		}
		.scroll-container {
			width: 100%;
			white-space: nowrap;
			.type-wrapper{
				display: flex;
				justify-content: flex-start;
				background-color: @page-background-color;
				padding: @md-padding 0;
				gap: @md-padding;
				flex-wrap: nowrap;
				width: auto;
				float: left;
				.type-item{
					padding: @small-margin @md-padding;
					color: @sub-title-color;
					border: 1rpx solid @gray-color;
					border-radius: @big-border-radius;
					background-color: @white-color;
					display: flex;
					justify-content: center;
					align-items: center;
					white-space: nowrap;
					flex-shrink: 0;
					gap:@small-margin;
					&.type-item-doc{
						display: flex;
					}
					&.type-item-language{
						color: #000;
					}
					&.type-item-active{
						border-color: @selected-color;
						color:  @selected-color;
					}
					&:first-child{
						margin-left: @md-padding;
					}
					&:last-child{
						margin-right: calc(@md-padding * 3);
					}
				}
			}
		}
		
		.input-wrapper{
			display: flex;
			gap:@md-padding;
			padding: @md-padding;
			background-color: @white-color;
			align-items: center;
			.chat-input{
				background-color: @page-background-color;
				flex: 1;
				height: @middle-avater;
				border-radius: @middle-avater;
				padding-left: @md-padding;
				box-sizing: border-box;
			}
			.icon-wrapper{
				display: flex;
				align-items: center;
				justify-content: center;
				border-radius: 50%;
				background-color: @page-background-color;
				width:  @middle-avater;
				height:  @middle-avater;
				.icon-sending{
					width: 35%;
					height: 35%;
					border-radius: @btn-border-radius;
					background-color: @sub-title-color;
				}
			}
		}
		.side-wrapper{
			// 历史记录抽屉：固定定位铺满屏幕，叠在页面之上，不参与文档流（避免把输入框顶走）
			position: fixed;
			left: 0;
			top: 0;
			width: 100%;
			height: 100%;
			z-index: 2;
			.side-mask{
				// 遮罩层铺满屏幕，点击可关闭抽屉
				position: absolute;
				left: 0;
				top: 0;
				width: 100%;
				height: 100%;
				background: @black-background-color;
				opacity: 0.5;
			}
			.pop-scroll-view{
				// 历史记录面板叠在遮罩之上
				position: relative;
				z-index: 1;
			}
		}
		.pop-scroll-view{
			background-color: @white-color;
			&.side-scroll-view{
				width: 80%;
			}
			height: 100vh;
			padding: @md-padding;
			box-sizing: border-box;
			.line{
				height: 1rpx;
				background-color: @gray-color;
				margin-bottom: @md-padding;
			}
			.history-list{
				padding: @md-padding;
				display: flex;
				flex-direction: column;
				gap: calc(@md-padding * 2);
				.chat-item{
					display: flex;
					flex-direction: column;
					gap:  @md-padding;
					.chat-time{
						color: @sub-title-color;
					}
					.chat-content{
						display: block;
						width: 100%;
						overflow: hidden;
						text-overflow: ellipsis;
						white-space: nowrap;
					}
				}
				
			}
		}
	}
</style>
