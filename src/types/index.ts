// import { type } from "os"
import type {CircleEnum} from '../common/enum';
import type { PositionEnum } from '../enum/index';

export type UserDataType = {
	id?: string;
    userAccount:     string;
    createDate?: string;
    updateDate?: string;
    username:   string;
    telephone:  string;
    email:      string;
    avater?:     string;
    birthday:   string;
    sex:        number;
    role?:       string;
    password:   string;
    sign:       string;
    region:     string;
    disabled?:   number;
    permission?: number;
}

export interface OptionType {
  text:string,
  value:string | number
}

// 歌曲字段
export type MusicType = {
	id : number, //主键
	albumId : number, // 专辑id
	songName : string, // 歌曲名称
	authorName : string, // 歌手名称
	authorId : number, // 歌手id
	albumName : string, // 专辑
	version : string, // 版本
	language : string, // 语言
	publishDate : string, // 发布时间
	wideAudioId : number, // 未使用字段
	isPublish : number, // 是否发布
	bigPackId : number, // 未使用字段
	finalId : number, // 未使用字段
	audioId : number, // 音频id
	similarAudioId : string, // 未使用字段
	isHot : number, // 是否热门
	albumAudioId : number, // 音频专辑id
	audioGroupId : number, // 歌曲组id
	cover : string, // 歌曲图片
	playUrl : string, // 网络播放地址
	localPlayUrl : string, // 本地播放地址
	sourceName : string, // 歌曲来源
	sourceUrl : string, // 来源地址
	createTime : string, // 创建时间
	updateTime : string, // 更新时间
	label : string, // 标签
	lyrics : string, // 歌词
	isLike : number, // 是否喜欢
	isFavorite?: number, // 是否收藏（大模型返回的歌曲列表里有该字段）
	categoryId?: number, // 分类id（getMusicListByCategoryId 返回的音乐带此字段，播放时回传 insertMusicRecord）
	duration?: number, // 歌曲总时长（秒，getMusicDetail 返回）
	needVip?: number, // 是否需要会员 1=会员专享 0=免费
	isVip?: boolean, // 是否有效会员（getMusicDetail 返回）
	isPurchased?: boolean, // 是否已购买该单曲（getMusicDetail 返回，永久有效）
	price?: number, // 单曲价格（元，getMusicDetail 返回；0=不单卖）
	isPreview?: boolean, // 是否试听（非会员遇到会员歌曲时为 true）
	localPreviewUrl?: string, // 本地试听地址
	times : number, //  听过的次数，在获取播放记录的时候才有
}

// 音乐分类字段（getMusicCategory 接口返回，data 为数组，每个元素字段如下）
export type MusicCategoryType = {
	id : number,// 分类id，作为 getMusicListByCategoryId 的 categoryId 参数
	img : string,// 分类图标
	category : string,// 分类名称
	classify : string,// 分类归属（用于区分模块类型，例如推荐歌手模块）
	create_time : string,// 创建时间
	update_time : string// 更新时间
}

// 歌手字段
export type MusicAuthorType = {
  id : number,//主键
  authorId : number,// 歌手id
  authorName: string,// 歌手名称
  language: string,// 语言
  isPublish : number,// 是否发布
  avatar: string,// 头像
  type : number,// 类型
  country: string,// 国家
  birthday: string,// 生日
  identity : number,// 身份
  rank : number,// 排名
  createTime: string,// 创建时间
  updateTime: string,// 更新时间
  total: string// 歌曲总数
  isLike:number,// 是否喜欢
}

// 点赞字段
export type LikeType = {
	id?:number,
	type:string,
	relationId:number,// 朋友圈id
	userId?:string,// 用户id
	username?:string,// 用户名称
	createTime?:string,// 创建时间
	updateTime?:string// 更新时间
}

// 评论字段
export type CommentType = {
	id:number,//主键
	content:string,//评论内容
	parentId:number,//父节点id
	type:string,
	topId:number,//顶级节点id
	relationId:number,//影片id
	createTime:string,//创建时间
	updateTime:string,//更新时间
	replyCount:number,//回复数量
	userId:string,//用户id
	username:string,//用户名
	avater:string,//用户头像
	replyUserId:string,//被回复者id
	replyUserName:string,//被回复者名称
	showCommentCount:string,//显示的回复数量
	replyPageNum:number,
	replyList:Array<CommentType>
}

export type CircleType = {
  id?:number,
  relationId:number,// 关联音乐audio_id或者电影movie_id
  content:string,// 朋友圈内容
  imgs?:string,// 朋友圈图片
  type:CircleEnum,// 类型
  userId?:string,// 用户id
  permission: number,// 权限
  username?:string,// 用户的昵称
  useravater?:string,// 用户头像
  createTime?:string,// 创建时间
  updateTime?:string,// 更新时间
  musicSongName?:string,// 歌曲名称
  musicAudioId?:string,// 歌曲id
  musicAuthorName?:string,// 歌曲作者
  musicAlbumName?:string,// 专辑名称
  musicCover?:string,// 音乐图片
  musicPlayUrl?:string,// 音乐播放地址
  musicLocalPlayUrl?:string,// 音乐本地播放地址
  musicLyrics?:string,// 歌词
  movieId?:string,// 电影id
  movieName?:string,// 电影名称
  movieDirector?:string,// 电影导演
  movieStar?:string,// 电影主演
  movieType?:string,// 电影类型
  movieCountryLanguage?:string,// 电影上映国家
  movieViewingState?:string,// 电影状态
  movieReleaseTime?:string,// 上映时间
  movieImg?:string,// 电影海报
  movieClassify?:string,// 电影分类
  movieLocalImg?:string,// 电影本地图片
  movieScore?:string,// 电影得分
  circleLikes?:Array<LikeType>,
  circleComments?: Array<CommentType> ,
}

// 音乐收藏夹类型
export type FavoriteDirectoryType = {
	id:number,//主键
	userId?:string;// 用户id
	name:string,// 用户名称
	checked?:number,// 当前这首歌曲是否在这个收藏夹内
	total?:number;// 歌单里面的歌曲总数
	createTime?:string;// 创建时间
	updateTime?:string;// 更新时间
	cover?:string;// 封面
}

// 音乐收藏夹音乐类型,只在提交时用到
export type FavoriteMusicType = {
	id?:number,//主键
	favoriteId:number;// 用户id
	musicId?:number,// 用户名称
	createTime?:string;// 创建时间
	updateTime?:string;// 更新时间
}

// 音乐收藏夹音乐类型,只在提交时用到
export type MusicAuthorCategoryType = {
	id:number,// 分类id
	categoryName:string,// 歌手分类名称
	rank:number,// 排名
	disabled?:number,// 是否禁用
	createTime:string,// 创建时间
	updateTime:string,// 更新时间
}

// 音乐收藏夹音乐类型,只在提交时用到
export type MusicRecordType = {
	musicId:number,// 音乐id
	platform:string,// 平台
	device:string,// 设备型号
	version:string,// 版本
	categoryId?:number// 分类id（可选，从分类列表播放时才有）
}

// insertMusicRecord 接口返回的播放记录（data 为 JSON 对象，含记录 id）
export type MusicRecordResponseType = {
	id:number,// 记录id（播放结束/切歌/退出App时上报播放时长的 recordId）
	musicId:number,// 音乐id
	categoryId?:number,// 分类id
	playDuration?:number,// 本次播放时长（秒）
	userId?:string,// 用户id
	platform?:string,// 平台
	version?:string,// 版本
	device?:string,// 设备型号
	createTime?:string,// 创建时间
	updateTime?:string// 更新时间
}

// 会员信息（getUserVipInfo 返回）
export type VipInfoType = {
	isVip:boolean,// 是否有效会员
	isExpired:boolean,// 是否已过期
	isForever:number,// 是否永久会员 1=是 0=否
	vipLevel:number,// 会员等级
	startTime:string | null,// 会员起始时间
	expireTime:string | null,// 会员到期时间
	packageId:number | null,// 套餐ID
	packageName:string | null,// 套餐名称
	lastOrderNo:string | null// 最近订单号
}

// 会员套餐（getVipPackageList 返回）
export type VipPackageType = {
	id:number,// 套餐ID
	name:string,// 套餐名称
	packageType:string,// duration=时长套餐 forever=永久
	price:number,// 现价（元）
	originalPrice:number | null,// 原价（划线价）
	durationDays:number,// 有效天数（永久套餐为0）
	description:string | null,// 套餐说明
	benefit:Array<string> | null,// 权益说明
	isRecommend:number,// 是否推荐 1=推荐 0=否
	sort:number,// 排序
	status:number// 1=上架 0=下架
}

// 会员订单（createVipOrder / payVipOrder 返回）
export type VipOrderType = {
	orderNo:string,// 订单号
	payStatus:number,// 0=待支付 1=已支付 2=已取消 3=已退款
	payType:string | null,// 支付方式
	payTime:string | null,// 支付时间
	price:number,// 价格
	packageId:number,// 套餐ID
	packageName:string,// 套餐名称
	durationDays:number,// 有效天数
	vipStartTime:string | null,// 本单生效起点
	vipExpireTime:string | null,// 本单生效后到期时间
	isVip:boolean,// 是否有效会员
	isExpired:boolean,// 是否已过期
	isForever:number,// 是否永久会员
	vipLevel:number,// 会员等级
	startTime:string | null,// 会员起始时间
	expireTime:string | null,// 会员到期时间
	lastOrderNo:string | null// 最近订单号
}

// 单曲订单（getPendingMusicOrder / createMusicOrder / payMusicOrder 返回）
export type MusicOrderType = {
	hasPendingOrder?: boolean,// 是否有待支付订单（getPendingMusicOrder 返回）
	orderNo?: string | null,// 订单号
	payStatus?: number | null,// 0=待支付 1=已支付 2=已取消
	payType?: string | null,// 支付方式
	payTime?: string | null,// 支付时间
	price?: number | null,// 订单金额（元）
	musicId?: number,// 歌曲id
	songName?: string | null,// 歌曲名快照
	authorName?: string | null,// 歌手名快照
	cover?: string | null,// 封面快照
	createTime?: string | null,// 下单时间
	isPurchased?: boolean// 是否已拥有该单曲
}

// 主体数据结构，键是时间前缀，值是该时间前缀下的消息组
export type ChatStructure = {
	timeAgo:string,
	list:Array<Array<ChatHistoryType>>
}

export type ChatModelType = {
  id:string,
  modelName:string,
  updateTime:string,
  createTime:string
}

// 聊天内容片段：大模型输出的正文里可能有 <music></music> 音乐列表，需要拆成富文本和音乐卡片两种片段渲染
export type ChatContentSegmentType = {
  type: 'text' | 'music', // 片段类型：text=富文本内容，music=音乐列表卡片
  content: string, // 富文本内容，只有 type 为 text 时有值
  musicList: Array<MusicType>, // 音乐列表，只有 type 为 music 时有值
}

// 聊天气泡
export type ChatType = {
  text?:string,
  position:PositionEnum,
  thinkContent?:string,
  responseContent?:string,
  start?:boolean
}
// 聊天气泡
export type ChatHistoryType = {
  id: number;          // 主键
  modelName:string,      // 模型id
  userId: string;      // 用户id
  files?: string;       // 文件（
  chatId: string;      // 会话id
  prompt: string;      // 提示词
  content: string;     // 内容
  createTime: string;  // 创建时间
  thinkContent?:string,// 思考内容
  responseContent?:string,// 正文内容
  timeAgo:string;// xx分钟、小时、天、月前
}

// ai会话列表条目（getChatSessionList 返回，每个会话一条）
export type ChatSessionType = {
  chatId: string,      // 会话id
  title: string,       // 会话标题（该会话首条提问，超20字截断）
  lastPrompt: string,  // 最后一轮提问
  lastTime: string,    // 最后对话时间（yyyy-MM-dd HH:mm:ss）
  turnCount: number,   // 轮次数
}

// ai会话详情条目（getChatHistoryDetail 返回，某会话的一轮对话）
export type ChatHistoryDetailType = {
  id: number,          // 记录id
  userId: string,      // 用户id
  files?: string,      // 附件
  chatId: string,      // 会话id
  prompt: string,      // 该轮提问
  content: string,     // 该轮回复内容（含 <think> 和 <music> 标签）
  modelId: string,     // 模型id
  createTime: string,  // 该轮时间（yyyy-MM-dd HH:mm:ss）
}

export type GroupedByChatIdType = {
  [chatId: string]: ChatHistoryType[];
}

export type GroupedByTimeAgoType = {
  [timeAgo: string]:  ChatHistoryType[][];
}

export type FileType = 'txt' | 'pdf';

export interface UploadFile {
  path: string;
  name: string;
  size: number;
  type: string;
}

export interface UploadResponse {
  code: number;
  message: string;
  data?: any;
  status:string;
}

export interface PayloadInterface {
  modelId: string;
  chatId:string; // 替换为实际聊天ID
  prompt: string;
  showThink:boolean;
  tenant_id?:string;
};

export interface DocumentInterface {
  id: string;// 文档id
  name: string; // 文档名称
  ext:string; // 文档格式
  userId: string;// 用户id
  createTime: string;//创建时间
  updateTime: string// 更新时间
  appId:string// 租户id
};

export interface OptionInterce {
		text:string,
		value:string | number
	}