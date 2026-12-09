export interface IUser {
    id: number
    name: string
    surname: string
    login: string
    password: string
    picture:string | undefined
    followers?: IUser[];
    following?: IUser[];
    isYouFollowing?: boolean;
    isFollowingYou?: boolean;  
    requested?: boolean;
    /** Own account only: 1 when people you chat with see that you read their messages */
    readReceipts?: number;
}

export type IAccount = Omit<IUser, 'password' | 'login'> & {
    posts: IPost[]
    followers: IUser[]
    following: IUser[]
    connection: {
        following: boolean
        followsMe?: boolean
        requested?: boolean
        blockedMe?: boolean
        didIBlock?: boolean
    }
} 

export interface IPost {
  id: string;
  content: string;
  picture?: string;
  likesCount: number;
  commentsCount: number;
  author: IUser;
  createdAt: string;
  title: string;
}

export interface IComment {
    id: number
    postId: number
    content: string
    user: IUser
}



export interface IResponse<T = unknown> {
    id: number
    name: string
    status: string
    message:string
    payload: T
}

export interface setPassword  {
    oldPassword:string
    newPassword:string
}

export interface Title {
    title:string
}

export interface IRequest {
    id: number
    user: IUser
}

export interface Post {
  postId?: number
  createdAt: string | number | Date
  id: number
  picture: string
  title: string
  likes?: IUser[]
  comments?: IComment[]
  author?: IUser
  isLiked?: boolean
  isReposted?: boolean
  repostsCount?: number
  hashtags?: string[]
  userId?: number
}
export type AuthUser = Pick<IUser, 'login' | 'password'>

export type NewUser = Omit<IUser, 'id'>
export interface IContext {
    user:IUser
    setUser:(user:IUser) => void 
}