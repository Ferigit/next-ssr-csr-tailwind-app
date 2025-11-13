import { ServerApiClient } from '@/lib/api/server';

export default async function ProfilePage() {
    const sessions: any = await ServerApiClient.fetch('/vodaod/homes/webLanding/1/0/20');
    console.log({ sessions })
    return (
        <div>
            <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
                {sessions?.data?.result?.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">No sessions found</p>
                ) : (
                    sessions?.data?.result?.map((session: any) => (
                        <div
                            key={session.deviceID}
                            className="border rounded p-3 flex items-center justify-between"
                        >
                            <div className="flex-1">
                                <p className="font-medium text-white">{session.terminalType}{session.deviceID}</p>
                                {session.current && (
                                    <span className="text-xs bg-blue-100 text-white px-2 py-1 rounded mt-1 inline-block">
                                        Current Device
                                    </span>
                                )}
                            </div>
                            {/* <button
                                onClick={() => handleReplaceSession(session.deviceID)}
                                disabled={isReplacing || session.current}
                                className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm ml-2"
                            >
                                {isReplacing ? 'Removing...' : 'Remove'}
                            </button> */}
                        </div>
                    ))
                )}
            </div>
            {/* { deviceList?.map((device: IDevice, index: number) => (
            <div
              key={device.deviceID}
              className={clsx(
                'mb-4 flex items-center justify-between rounded-[16px] bg-[#E1E4F2] p-5 dark:bg-[#222334]'
              )}
            >
              <span className='flex items-center justify-start gap-x-2 font-semibold text-black-400 dark:text-white'>
                {getDeviceIcon(device.terminalType)}
                <span className='mx-5'>{getDeviceName(device.terminalType)}</span>

              </span>
              <span
                className='flex cursor-pointer items-center justify-end gap-x-3 text-[#8C1D18] text-[#8C1D18] dark:text-[#E46962]'
                onClick={() => handleRemoveSession(device.deviceID)}
              >
                <svg
                  width='15'
                  height='18'
                  viewBox='0 0 15 18'
                  fill='none'
                  xmlns='http://www.w3.org/2000/svg'
                >
                  <path
                    d='M9.88889 1H2.77778C2.30628 1 1.8541 1.1873 1.5207 1.5207C1.1873 1.8541 1 2.30628 1 2.77778V15.2222C1 15.6937 1.1873 16.1459 1.5207 16.4793C1.8541 16.8127 2.30628 17 2.77778 17H9.88889M13.4444 9L9.88889 5.44444M13.4444 9L9.88889 12.5556M13.4444 9H4.55556'
                    stroke={theme !== 'dark' ? '#8C1D18' : '#E46962'}
                    stroke-width='2'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                  />
                </svg>
                <span>خروج از دستگاه</span>
              </span>
            </div>
          ))} */}
        </div>
    );
}

